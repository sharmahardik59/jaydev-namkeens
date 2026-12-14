import React, { useMemo, useState } from 'react';
import { DEFAULT_PAGE_SIZE, paginateAndFilter, type Order } from '@jaydev/domain';
import { formatInr, formatIstTime, type TranslationDictionary } from '@jaydev/i18n';
import { MapsDispatchButton } from '../../components/common/MapsDispatchButton';
import { SearchPaginationBar } from '../../components/common/SearchPaginationBar';

interface Props {
  t: TranslationDictionary;
  orders: Order[];
  onDispatchOrder: (orderId: string) => void;
  onGenerateBill: (orderId: string) => void;
  onRefresh: () => void;
}

export const AdminOrdersPage: React.FC<Props> = ({ t, orders, onDispatchOrder, onGenerateBill, onRefresh }) => {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const paged = useMemo(
    () =>
      paginateAndFilter(
        orders,
        query,
        (o, q) => o.storeName.toLowerCase().includes(q) || o.storeAddress.toLowerCase().includes(q),
        page,
        DEFAULT_PAGE_SIZE
      ),
    [orders, query, page]
  );

  return (
    <section className="space-y-5">
      <h1 className="font-display text-3xl">{t.navOrders}</h1>
      <SearchPaginationBar
        query={query}
        onQueryChange={(v) => { setQuery(v); setPage(1); }}
        placeholder="Search by store name or town..."
        page={paged.page}
        totalPages={paged.totalPages}
        totalCount={paged.totalCount}
        onPrev={() => setPage((p) => Math.max(1, p - 1))}
        onNext={() => setPage((p) => Math.min(paged.totalPages, p + 1))}
        onRefresh={onRefresh}
      />
      <div className="max-h-[65vh] space-y-3 overflow-y-auto scroll-smooth pr-1">
        {paged.items.map((order) => (
          <article key={order.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5" style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}>
            <div>
              <p className="font-mono-num text-xs opacity-70">{order.orderNumber} • {formatIstTime(order.createdAt)}</p>
              <h2 className="text-base font-semibold">{order.storeName}</h2>
              <p className="text-xs opacity-75">{order.storeAddress}</p>
              <p className="font-mono-num mt-1 text-sm font-semibold">
                {order.totalPacks} packs ({order.totalWeightKg} kg) — {formatInr(order.subtotalInr)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <MapsDispatchButton address={order.storeAddress} label={t.openDirections} />
              {order.status === 'pending' && (
                <button type="button" onClick={() => onDispatchOrder(order.id)} className="rounded-xl px-3.5 py-2 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--jn-primary)' }}>
                  Dispatch &amp; Update Stock
                </button>
              )}
              <button type="button" onClick={() => onGenerateBill(order.id)} className="rounded-xl border px-3.5 py-2 text-xs font-semibold" style={{ borderColor: 'var(--jn-outline)' }}>
                {t.generateBill}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
