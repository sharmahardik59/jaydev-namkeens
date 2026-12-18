import React, { useMemo, useState } from 'react';
import { isLowStock, type SnackCategory, type SnackItem } from '@jaydev/domain';
import { formatInr, formatWeight, type TranslationDictionary } from '@jaydev/i18n';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { getSnackPhotoUrl, SNACK_CATEGORY_LABELS } from '../../services/stitchAssets';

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
  const [selectedCategory, setSelectedCategory] = useState<'all' | SnackCategory>('all');
  const [query, setQuery] = useState('');

  const filteredSnacks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return snacks.filter((s) => {
      const catMatch = selectedCategory === 'all' || s.category === selectedCategory;
      const qMatch = !q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [snacks, selectedCategory, query]);

  const totalPacks = Object.values(cart).reduce((a, b) => a + b, 0);
  const totalInr = snacks.reduce((sum, s) => sum + (cart[s.id] ?? 0) * s.unitPriceInr, 0);

  return (
    <section className="space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">{t.navCatalog}</h1>
          <p className="text-sm opacity-75">
            Fresh Sihunj Chowkdi wholesale batches — tap + to add packs to your store order.
          </p>
        </div>
        <div
          className="flex w-full items-center gap-2 rounded-xl border px-3 py-2 sm:w-72"
          style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
        >
          <MaterialIcon name="search" size={18} className="opacity-60" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Sev, Chawana, Wafers..."
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>
      </div>

      {/* Stitch Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
                active ? 'text-white shadow-sm' : 'opacity-80 hover:opacity-100'
              }`}
              style={{
                backgroundColor: active ? 'var(--jn-primary)' : 'var(--jn-surface-lowest)',
                borderColor: active ? 'var(--jn-primary)' : 'var(--jn-outline)',
              }}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Stitch Product Photo Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredSnacks.map((snack) => {
          const qty = cart[snack.id] ?? 0;
          const low = isLowStock(snack);
          return (
            <article
              key={snack.id}
              className="group overflow-hidden rounded-2xl border transition-shadow hover:shadow-md"
              style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
            >
              <div className="relative h-44 w-full overflow-hidden bg-black/5">
                <img
                  src={getSnackPhotoUrl(snack.category)}
                  alt={snack.name}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span
                  className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm"
                  style={{ backgroundColor: 'rgba(35, 26, 19, 0.78)' }}
                >
                  {SNACK_CATEGORY_LABELS[snack.category]}
                </span>
                <span
                  className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold shadow-sm ${
                    low ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {low ? `Low: ${snack.availableStockKg} kg` : `${snack.availableStockKg} kg ready`}
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-semibold leading-snug">{snack.name}</h2>
                    <p className="font-mono-num text-xs opacity-65">
                      {snack.code} • {formatWeight(snack.packWeightGrams)} pack
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <div>
                    <p className="font-mono-num text-lg font-bold" style={{ color: 'var(--jn-primary)' }}>
                      {formatInr(snack.unitPriceInr)}
                    </p>
                    <p className="text-[11px] opacity-65">per wholesale pack</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Decrease ${snack.name}`}
                      onClick={() =>
                        setCart((p) => ({ ...p, [snack.id]: Math.max(0, (p[snack.id] ?? 0) - 1) }))
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-xl border text-base font-bold transition-colors hover:opacity-80"
                      style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }}
                    >
                      −
                    </button>
                    <span className="font-mono-num w-7 text-center text-sm font-bold">{qty}</span>
                    <button
                      type="button"
                      aria-label={`Increase ${snack.name}`}
                      onClick={() => setCart((p) => ({ ...p, [snack.id]: (p[snack.id] ?? 0) + 1 }))}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-base font-bold text-white shadow-sm transition-opacity hover:opacity-90"
                      style={{ backgroundColor: 'var(--jn-primary)' }}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Floating Stitch Saffron Cart Bar */}
      {totalPacks > 0 && (
        <div
          className="fixed bottom-16 left-4 right-4 z-30 mx-auto flex max-w-2xl items-center justify-between rounded-2xl px-5 py-3.5 text-white shadow-xl md:bottom-6"
          style={{ backgroundColor: 'var(--jn-primary)' }}
        >
          <div className="flex items-center gap-3">
            <MaterialIcon name="shopping_bag" size={24} filled />
            <div>
              <p className="text-xs opacity-90">{totalPacks} wholesale packs selected</p>
              <p className="font-mono-num text-lg font-bold">{formatInr(totalInr)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onProceedCheckout(cart)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-bold shadow-sm transition-opacity hover:opacity-95"
            style={{ color: '#231A13' }}
          >
            <span>Review Order</span>
            <MaterialIcon name="arrow_forward" size={16} />
          </button>
        </div>
      )}
    </section>
  );
};
