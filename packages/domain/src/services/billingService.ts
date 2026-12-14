import type { Order, OrderItem, WholesaleBill } from '../types';
import { packsToKg, roundKg } from './stockCalculator';

export interface BillTaxOptions {
  taxEnabled?: boolean;
  gstin?: string | null;
  cgstRate?: number;
  sgstRate?: number;
}

export function roundInr(value: number): number {
  return Math.round(value * 100) / 100;
}

export function buildOrderItems(
  lines: Array<{
    snackId: string;
    snackName: string;
    packWeightGrams: 250 | 500 | 1000 | 5000;
    quantityPacks: number;
    unitPriceInr: number;
  }>
): { items: OrderItem[]; totalPacks: number; totalWeightKg: number; subtotalInr: number } {
  const items: OrderItem[] = [];
  let totalPacks = 0;
  let totalWeightKg = 0;
  let subtotalInr = 0;

  for (const line of lines) {
    if (line.quantityPacks <= 0) continue;
    const lineWeightKg = packsToKg(line.packWeightGrams, line.quantityPacks);
    const lineTotalInr = roundInr(line.quantityPacks * line.unitPriceInr);
    items.push({
      snackId: line.snackId,
      snackName: line.snackName,
      packWeightGrams: line.packWeightGrams,
      quantityPacks: line.quantityPacks,
      unitPriceInr: line.unitPriceInr,
      lineWeightKg,
      lineTotalInr,
    });
    totalPacks += line.quantityPacks;
    totalWeightKg = roundKg(totalWeightKg + lineWeightKg);
    subtotalInr = roundInr(subtotalInr + lineTotalInr);
  }

  return { items, totalPacks, totalWeightKg, subtotalInr };
}

export function generateWholesaleBill(
  order: Order,
  billId: string,
  billNumber: string,
  taxOptions: BillTaxOptions = {}
): WholesaleBill {
  const taxEnabled = Boolean(taxOptions.taxEnabled);
  const cgstRate = taxEnabled ? (taxOptions.cgstRate ?? 0) : 0;
  const sgstRate = taxEnabled ? (taxOptions.sgstRate ?? 0) : 0;
  const subtotalInr = roundInr(order.items.reduce((sum, item) => sum + item.lineTotalInr, 0));
  const cgstAmountInr = taxEnabled ? roundInr((subtotalInr * cgstRate) / 100) : 0;
  const sgstAmountInr = taxEnabled ? roundInr((subtotalInr * sgstRate) / 100) : 0;
  const grandTotalInr = roundInr(subtotalInr + cgstAmountInr + sgstAmountInr);

  return {
    id: billId,
    billNumber,
    orderId: order.id,
    orderNumber: order.orderNumber,
    storeId: order.storeId,
    storeName: order.storeName,
    storeAddress: order.storeAddress,
    storePhone: order.storePhone,
    items: order.items,
    subtotalInr,
    taxEnabled,
    gstin: taxEnabled ? (taxOptions.gstin ?? null) : null,
    cgstRate,
    sgstRate,
    cgstAmountInr,
    sgstAmountInr,
    grandTotalInr,
    paymentStatus: 'unpaid',
    issuedAt: new Date().toISOString(),
  };
}
