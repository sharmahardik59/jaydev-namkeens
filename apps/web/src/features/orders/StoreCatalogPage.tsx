import React, { useMemo, useState } from 'react';
import { buildOrderItems, type SnackItem } from '@jaydev/domain';
import { formatInr, formatWeight, type TranslationDictionary } from '@jaydev/i18n';

interface Props {
  t: TranslationDictionary;
  snacks: SnackItem[];
  onProceedCheckout: (cart: Record<string, number>) => void;
}

export const StoreCatalogPage: React.FC<Props> = ({ t, snacks, onProceedCheckout }) => {
  const [cart, setCart] = useState<Record<string, number>>({});

  const updateQty = (snackId: string, delta: number) =>
    setCart((prev) => ({ ...prev, [snackId]: Math.max(0, (prev[snackId] ?? 0) + delta) }));

  const summary = useMemo(
    () =>
      buildOrderItems(
        snacks.map((s) => ({
          snackId: s.id,
          snackName: s.name,
          packWeightGrams: s.packWeightGrams,
          quantityPacks: cart[s.id] ?? 0,
          unitPriceInr: s.unitPriceInr,
        }))
      ),
    [snacks, cart]
  );

  return (
    <section className="space-y-5 pb-24">
      <h1 className="font-display text-3xl">{t.navCatalog}</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {snacks.map((snack) => {
          const qty = cart[snack.id] ?? 0;
          return (
            <div key={snack.id} className="flex flex-col justify-between rounded-2xl border p-5" style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}>
              <div>
                <h2 className="text-base font-semibold">{snack.name}</h2>
                <p className="font-mono-num text-xs opacity-70">{formatWeight(snack.packWeightGrams)}</p>
                <p className="font-mono-num mt-2 text-lg font-bold">{formatInr(snack.unitPriceInr)}</p>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <button type="button" onClick={() => updateQty(snack.id, -1)} className="h-9 w-9 rounded-xl border font-bold" style={{ borderColor: 'var(--jn-outline)' }}>-</button>
                <span className="font-mono-num text-base font-semibold">{qty}</span>
                <button type="button" onClick={() => updateQty(snack.id, 1)} className="h-9 w-9 rounded-xl font-bold text-white" style={{ backgroundColor: 'var(--jn-primary)' }}>+</button>
              </div>
            </div>
          );
        })}
      </div>

      {summary.totalPacks > 0 && (
        <div className="fixed bottom-4 left-1/2 z-30 flex w-[92%] max-w-2xl -translate-x-1/2 items-center justify-between rounded-2xl px-5 py-3.5 text-white shadow-xl" style={{ backgroundColor: 'var(--jn-primary)' }}>
          <div>
            <p className="font-mono-num text-xs opacity-90">{summary.totalPacks} packs • {summary.totalWeightKg} kg</p>
            <p className="font-mono-num text-lg font-bold">{formatInr(summary.subtotalInr)}</p>
          </div>
          <button type="button" onClick={() => onProceedCheckout(cart)} className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-stone-900">
            {t.placeOrder}
          </button>
        </div>
      )}
    </section>
  );
};
