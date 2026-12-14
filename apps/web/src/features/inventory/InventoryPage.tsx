import React, { useMemo, useState } from 'react';
import { DEFAULT_PAGE_SIZE, isLowStock, paginateAndFilter, type SnackItem } from '@jaydev/domain';
import { formatInr, formatWeight, type TranslationDictionary } from '@jaydev/i18n';
import { SearchPaginationBar } from '../../components/common/SearchPaginationBar';

interface Props {
  t: TranslationDictionary;
  snacks: SnackItem[];
  onQuickRestock: (snackId: string, addKg: number) => void;
  onRefresh: () => void;
}

export const InventoryPage: React.FC<Props> = ({ t, snacks, onQuickRestock, onRefresh }) => {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const paged = useMemo(
    () =>
      paginateAndFilter(
        snacks,
        query,
        (s, q) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q),
        page,
        DEFAULT_PAGE_SIZE
      ),
    [snacks, query, page]
  );

  return (
    <section className="space-y-5">
      <h1 className="font-display text-3xl">{t.navInventory}</h1>
      <SearchPaginationBar
        query={query}
        onQueryChange={(v) => { setQuery(v); setPage(1); }}
        placeholder="Search snacks by name or code..."
        page={paged.page}
        totalPages={paged.totalPages}
        totalCount={paged.totalCount}
        onPrev={() => setPage((p) => Math.max(1, p - 1))}
        onNext={() => setPage((p) => Math.min(paged.totalPages, p + 1))}
        onRefresh={onRefresh}
      />
      <div className="max-h-[65vh] overflow-auto scroll-smooth rounded-2xl border" style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}>
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 border-b text-xs uppercase opacity-90" style={{ background: 'var(--jn-surface-low)', borderColor: 'var(--jn-outline)' }}>
            <tr>
              <th className="px-4 py-3">Snack Name</th>
              <th className="px-4 py-3">Pack Size</th>
              <th className="px-4 py-3 text-right">Wholesale Rate</th>
              <th className="px-4 py-3 text-right">Main Stock</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {paged.items.map((snack) => {
              const low = isLowStock(snack);
              return (
                <tr key={snack.id} className="border-b last:border-none" style={{ borderColor: 'var(--jn-outline)' }}>
                  <td className="px-4 py-3 font-medium">
                    {snack.name}
                    {low && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">Low Stock</span>}
                  </td>
                  <td className="font-mono-num px-4 py-3">{formatWeight(snack.packWeightGrams)}</td>
                  <td className="font-mono-num px-4 py-3 text-right">{formatInr(snack.unitPriceInr)}</td>
                  <td className="font-mono-num px-4 py-3 text-right font-semibold">{snack.availableStockKg} kg</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onQuickRestock(snack.id, 10)}
                      className="rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
                      style={{ backgroundColor: 'var(--jn-primary)' }}
                    >
                      {t.restockTenKg}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
