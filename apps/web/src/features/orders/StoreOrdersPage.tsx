import React, { useMemo, useState } from 'react';
import type { Order } from '@jaydev/domain';
import { formatInr, formatIstTime, type TranslationDictionary } from '@jaydev/i18n';

interface Props {
  t: TranslationDictionary;
  orders: Order[];
  onRefresh: () => void;
}

const STEPS = ['pending', 'packed', 'dispatched', 'delivered'] as const;

const SLOT_LABELS: Record<string, string> = {
  tomorrow_morning: 'Tomorrow Morning',
  afternoon_route: 'Afternoon Route',
  urgent: 'Urgent Dispatch',
};

export const StoreOrdersPage: React.FC<Props> = ({ t, orders, onRefresh }) => {
  const [statusFilter, setStatusFilter] = useState<'all' | Order['status']>('all');

  const filtered = useMemo(
    () => (statusFilter === 'all' ? orders : orders.filter((o) => o.status === statusFilter)),
    [orders, statusFilter]
  );

  return (
    <section className="space-y-6 pb-20 md:pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">{t.navMyOrders}</h1>
          <p className="text-xs opacity-70">Track live dispatch status from Sihunj Chowkdi Hub</p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="rounded-xl border px-4 py-2 text-xs font-semibold"
          style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-lowest)' }}
        >
          Refresh Orders
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['all', 'pending', 'packed', 'dispatched', 'delivered', 'cancelled'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className="rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize"
            style={
              statusFilter === st
                ? { backgroundColor: 'var(--jn-primary)', color: '#FFFFFF' }
                : { backgroundColor: 'var(--jn-surface-low)', color: 'var(--jn-on-surface)' }
            }
          >
            {st}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div
          className="rounded-2xl border p-8 text-center text-sm opacity-75"
          style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
        >
          No orders found in this status.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const activeIdx = STEPS.indexOf(order.status as (typeof STEPS)[number]);
            return (
              <div
                key={order.id}
                className="rounded-2xl border p-5 space-y-4"
                style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono-num text-sm font-bold">{order.orderNumber}</p>
                    <p className="text-xs opacity-70">
                      {formatIstTime(order.createdAt)} • {SLOT_LABELS[order.deliverySlot] ?? order.deliverySlot}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono-num text-lg font-bold" style={{ color: 'var(--jn-primary)' }}>
                      {formatInr(order.subtotalInr)}
                    </p>
                    <p className="font-mono-num text-xs opacity-70">
                      {order.totalPacks} packs • {order.totalWeightKg} kg
                    </p>
                  </div>
                </div>

                {order.status === 'cancelled' ? (
                  <p className="rounded-xl px-3 py-2 text-xs font-semibold" style={{ background: '#FFDAD6', color: '#BA1A1A' }}>
                    Order Cancelled
                  </p>
                ) : (
                  <div className="grid grid-cols-4 gap-2">
                    {STEPS.map((step, idx) => {
                      const reached = idx <= activeIdx;
                      return (
                        <div key={step} className="space-y-1">
                          <div
                            className="h-2 rounded-full"
                            style={{
                              backgroundColor: reached ? 'var(--jn-primary)' : 'var(--jn-surface-high)',
                            }}
                          />
                          <p className={`text-[11px] font-semibold capitalize ${reached ? '' : 'opacity-50'}`}>
                            {step}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {order.notes && <p className="text-xs opacity-75">Note: {order.notes}</p>}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
