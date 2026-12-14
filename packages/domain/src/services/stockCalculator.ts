import type { OrderItem, PackWeightGrams, SnackItem } from '../types';

export const DEFAULT_LOW_STOCK_THRESHOLD_KG = 10;

export function roundKg(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function packsToKg(packWeightGrams: PackWeightGrams, quantityPacks: number): number {
  if (quantityPacks < 0 || !Number.isInteger(quantityPacks)) {
    throw new Error('Quantity must be a non-negative whole number.');
  }
  return roundKg((packWeightGrams * quantityPacks) / 1000);
}

export function isLowStock(item: Pick<SnackItem, 'availableStockKg' | 'lowStockThresholdKg'>): boolean {
  const threshold = item.lowStockThresholdKg ?? DEFAULT_LOW_STOCK_THRESHOLD_KG;
  return item.availableStockKg < threshold;
}

export interface StockDeductionResult {
  ok: boolean;
  updatedStock: SnackItem[];
  insufficientItems: Array<{ snackId: string; snackName: string; requiredKg: number; availableKg: number }>;
  lowStockAlerts: SnackItem[];
}

export function deductMainStockForOrder(
  currentStock: SnackItem[],
  orderItems: Pick<OrderItem, 'snackId' | 'snackName' | 'packWeightGrams' | 'quantityPacks'>[]
): StockDeductionResult {
  const stockMap = new Map(currentStock.map((item) => [item.id, { ...item }]));
  const requiredBySnack = new Map<string, { name: string; kg: number }>();

  for (const line of orderItems) {
    const kg = packsToKg(line.packWeightGrams, line.quantityPacks);
    const prev = requiredBySnack.get(line.snackId);
    requiredBySnack.set(line.snackId, {
      name: line.snackName,
      kg: roundKg((prev?.kg ?? 0) + kg),
    });
  }

  const insufficientItems: StockDeductionResult['insufficientItems'] = [];
  for (const [snackId, req] of requiredBySnack.entries()) {
    const stockItem = stockMap.get(snackId);
    const availableKg = stockItem ? stockItem.availableStockKg : 0;
    if (!stockItem || availableKg < req.kg) {
      insufficientItems.push({
        snackId,
        snackName: stockItem?.name ?? req.name,
        requiredKg: req.kg,
        availableKg,
      });
    }
  }

  if (insufficientItems.length > 0) {
    return { ok: false, updatedStock: currentStock, insufficientItems, lowStockAlerts: [] };
  }

  const now = new Date().toISOString();
  const lowStockAlerts: SnackItem[] = [];
  for (const [snackId, req] of requiredBySnack.entries()) {
    const stockItem = stockMap.get(snackId)!;
    stockItem.availableStockKg = roundKg(stockItem.availableStockKg - req.kg);
    stockItem.updatedAt = now;
    if (isLowStock(stockItem)) {
      lowStockAlerts.push(stockItem);
    }
  }

  return {
    ok: true,
    updatedStock: Array.from(stockMap.values()),
    insufficientItems: [],
    lowStockAlerts,
  };
}

export function restockSnackItem(item: SnackItem, addKg: number): SnackItem {
  if (addKg <= 0) {
    throw new Error('Restock weight must be greater than zero.');
  }
  return {
    ...item,
    availableStockKg: roundKg(item.availableStockKg + addKg),
    updatedAt: new Date().toISOString(),
  };
}
