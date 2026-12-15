import React, { useMemo, useState } from 'react';
import { buildOrderItems, isLowStock, type SnackCategory, type SnackItem } from '@jaydev/domain';
import { formatInr, formatWeight, type TranslationDictionary } from '@jaydev/i18n';

interface Props {
  t: TranslationDictionary;
  snacks: SnackItem[];
  onProceedCheckout: (cart: Record<string, number>) => void;
}

const CATEGORIES: Array<{ id: 'all' | SnackCategory; label: string }> = [
  { id: 'all', label: 'All Snacks' },
  { id: 'sev', label: 'Sev' },
  { id: 'chawana_mix', label: 'Chawana Mix' },
  { id: 'tumtum_kurkure', label: 'Tumtum & Kurkure' },
  { id: 'chakri_gathiya', label: 'Chakri & Gathiya' },
  { id: 'wafers', label: 'Wafers' },
];

export const StoreCatalogPage: React.FC<Props> = ({ t, snacks, onProceedCheckout }) => {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [category, setCategory] = useState<'all' | SnackCategory>('all');
  const [query, setQuery] = useState('');

  const updateQty = (snackId: string, delta: number) =>
    setCart((prev) => ({ ...prev, [snackId]: Math.max(0, (prev[snackId] ?? 0) + delta) }));

  const filteredSnacks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return snacks.filter((s) => {
      if (category !== 'all' && s.category !== category) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q);
    });
  }, [snacks, category, query]);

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
    <section className="space-y-5 pb-28">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">{t.navCatalog}</h1>
          <p className="text-xs opacity-70">Fresh wholesale namkeen packs direct from Sihunj Chowkdi Hub</p>
        </div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search snack name or code..."
          className="w-full max-w-xs rounded-xl border px-3.5 py-2 text-sm"
          style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-lowest)' }}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className="rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors"
            style={
              category === cat.id
                ? { backgroundColor: 'var(--jn-primary)', color: '#FFFFFF' }
                : { backgroundColor: 'var(--jn-surface-low)', color: 'var(--jn-on-surface)' }
            }
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredSnacks.map((snack) => {
          const qty = cart[snack.id] ?? 0;
          const low = isLowStock(snack.availableStockKg, snack.lowStockThresholdKg);
          return (
            <div
              key={snack.id}
              className="flex flex-col justify-between rounded-2xl border p-5"
              style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-semibold">{snack.name}</h2>
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                    style={
                      low
                        ? { backgroundColor: '#FFE8C2', color: '#9A5B00' }
                        : { backgroundColor: '#D1F2E1', color: '#146C43' }
                    }
                  >
                    {snack.availableStockKg} kg
                  </span>
                </div>
                <p className="font-mono-num mt-0.5 text-xs opacity-70">
                  {snack.code} • {formatWeight(snack.packWeightGrams)}
                </p>
                <p className="font-mono-num mt-2 text-lg font-bold" style={{ color: 'var(--jn-primary)' }}>
                  {formatInr(snack.unitPriceInr)}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => updateQty(snack.id, -1)}
                  className="h-9 w-9 rounded-xl border font-bold"
                  style={{ borderColor: 'var(--jn-outline)' }}
                >
                  -
                </button>
                <span className="font-mono-num text-base font-semibold">{qty}</span>
                <button
                  type="button"
                  onClick={() => updateQty(snack.id, 1)}
                  className="h-9 w-9 rounded-xl font-bold text-white"
                  style={{ backgroundColor: 'var(--jn-primary)' }}
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {summary.totalPacks > 0 && (
        <div
          className="fixed bottom-16 md:bottom-4 left-1/2 z-30 flex w-[92%] max-w-2xl -translate-x-1/2 items-center justify-between rounded-2xl px-5 py-3.5 text-white shadow-xl"
          style={{ backgroundColor: 'var(--jn-primary)' }}
        >
          <div>
            <p className="font-mono-num text-xs opacity-90">
              {summary.totalPacks} packs • {summary.totalWeightKg} kg
            </p>
            <p className="font-mono-num text-lg font-bold">{formatInr(summary.subtotalInr)}</p>
          </div>
          <button
            type="button"
            onClick={() => onProceedCheckout(cart)}
            className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-stone-900"
          >
            {t.placeOrder}
          </button>
        </div>
      )}
    </section>
  );
};
