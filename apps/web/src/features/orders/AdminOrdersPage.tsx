import React, { useMemo, useState } from 'react';
import { DEFAULT_PAGE_SIZE, paginateAndFilter, type Order, type OrderStatus } from '@jaydev/domain';
import { formatInr, formatIstTime, type TranslationDictionary } from '@jaydev/i18n';
import { MapsDispatchButton } from '../../components/common/MapsDispatchButton';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { SearchPaginationBar } from '../../components/common/SearchPaginationBar';

interface Props {
  t: TranslationDictionary;
  orders: Order[];
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
  onGenerateBill: (orderId: string) => void;
  onRefresh: () => void;
}

const STEPS: OrderStatus[] = ['pending', 'packed', 'dispatched', 'delivered'];

const STATUS_BADGE: Record<OrderStatus, { bg: string; fg: string; label: string }> = {
  pending: { bg: '#FFE8C2', fg: '#9A5B00', label: 'Pending' },
  packed: { bg: '#E3F2FD', fg: '#005F9D', label: 'Packed' },
  dispatched: { bg: '#EDE7F6', fg: '#3F4B9B', label: 'Dispatched' },
  delivered: { bg: '#D1F2E1', fg: '#146C43', label: 'Delivered' },
  cancelled: { bg: '#FFDAD6', fg: '#BA1A1A', label: 'Cancelled' },
};

export const AdminOrdersPage: React.FC<Props> = ({
  t,
  orders,
  onUpdateStatus,
  onGenerateBill,
  onRefresh,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [page, setPage] = useState(1);

  const filteredByStatus = useMemo(
    () => (statusFilter === 'all' ? orders : orders.filter((o) => o.status === statusFilter)),
    [orders, statusFilter]
  );

  const paged = useMemo(
    () =>
      paginateAndFilter(
        filteredByStatus,
        query,
        (o, q) =>
          o.storeName.toLowerCase().includes(q) ||
          o.storeAddress.toLowerCase().includes(q) ||
          o.orderNumber.toLowerCase().includes(q),
        page,
        DEFAULT_PAGE_SIZE
      ),
    [filteredByStatus, query, page]
  );

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">{t.navOrders}</h1>
          <p className="text-sm opacity-75">
            Track wholesale orders from packing to Sihunj Chowkdi dispatch &amp; billing.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'pending', 'packed', 'dispatched', 'delivered'] as const).map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition-all ${
                  active ? 'text-white shadow-sm' : 'opacity-80 hover:opacity-100'
                }`}
                style={{
                  backgroundColor: active ? 'var(--jn-primary)' : 'var(--jn-surface-lowest)',
                  borderColor: active ? 'var(--jn-primary)' : 'var(--jn-outline)',
                }}
              >
                {st}
              </button>
            );
          })}
        </div>
      </div>

      <SearchPaginationBar
        query={query}
        onQueryChange={(v) => {
          setQuery(v);
          setPage(1);
        }}
        placeholder="Search by order number, store name, or town..."
        page={paged.page}
        totalPages={paged.totalPages}
        totalCount={paged.totalCount}
        onPrev={() => setPage((p) => Math.max(1, p - 1))}
        onNext={() => setPage((p) => Math.min(paged.totalPages, p + 1))}
        onRefresh={onRefresh}
      />

      <div className="max-h-[65vh] space-y-3 overflow-y-auto scroll-smooth pr-1">
        {paged.items.map((order) => {
          const badge = STATUS_BADGE[order.status] ?? STATUS_BADGE.pending;
          const stepIdx = STEPS.indexOf(order.status);
          return (
            <article
              key={order.id}
              className="space-y-4 rounded-2xl border p-5 transition-shadow hover:shadow-sm"
              style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-xs font-semibold opacity-75">
                      {order.orderNumber}
                    </span>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      style={{ backgroundColor: badge.bg, color: badge.fg }}
                    >
                      {badge.label}
                    </span>
                    <span className="text-xs opacity-60">{formatIstTime(order.createdAt)}</span>
                  </div>
                  <h2 className="mt-1 text-base font-semibold">{order.storeName}</h2>
                  <p className="text-xs opacity-75">{order.storeAddress}</p>
                  <p className="font-mono-num mt-1.5 text-sm font-bold" style={{ color: 'var(--jn-primary)' }}>
                    {order.totalPacks} packs ({order.totalWeightKg} kg) • {formatInr(order.subtotalInr)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <MapsDispatchButton address={order.storeAddress} label={t.openDirections} />
                  {order.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(order.id, 'packed')}
                      className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold"
                      style={{ borderColor: 'var(--jn-primary)', color: 'var(--jn-primary)' }}
                    >
                      <MaterialIcon name="inventory" size={15} />
                      <span>Mark Packed</span>
                    </button>
                  )}
                  {(order.status === 'pending' || order.status === 'packed') && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(order.id, 'dispatched')}
                      className="inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
                      style={{ backgroundColor: 'var(--jn-primary)' }}
                    >
                      <MaterialIcon name="local_shipping" size={15} />
                      <span>Dispatch</span>
                    </button>
                  )}
                  {order.status === 'dispatched' && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(order.id, 'delivered')}
                      className="inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
                      style={{ backgroundColor: '#146C43' }}
                    >
                      <MaterialIcon name="check_circle" size={15} />
                      <span>Mark Delivered</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onGenerateBill(order.id)}
                    className="inline-flex items-center gap-1 rounded-xl border px-3.5 py-2 text-xs font-semibold"
                    style={{ borderColor: 'var(--jn-outline)' }}
                  >
                    <MaterialIcon name="receipt_long" size={15} />
                    <span>{t.generateBill}</span>
                  </button>
                </div>
              </div>

              {/* 4-Step Stitch Order Lifecycle Tracker */}
              <div className="grid grid-cols-4 gap-2 pt-1">
                {STEPS.map((step, i) => {
                  const done = stepIdx >= i;
                  return (
                    <div key={step} className="space-y-1">
                      <div
                        className="h-1.5 rounded-full transition-colors"
                        style={{
                          backgroundColor: done ? 'var(--jn-primary)' : 'var(--jn-surface-high)',
                        }}
                      />
                      <p
                        className={`text-center text-[10px] font-semibold capitalize ${
                          done ? 'opacity-100' : 'opacity-45'
                        }`}
                      >
                        {step}
                      </p>
                    </div>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
