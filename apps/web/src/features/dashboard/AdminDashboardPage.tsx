import React from 'react';
import { Link } from 'react-router-dom';
import { isLowStock, type Order, type SnackItem } from '@jaydev/domain';
import { formatInr, formatIstTime, formatWeight, type TranslationDictionary } from '@jaydev/i18n';
import { MapsDispatchButton } from '../../components/common/MapsDispatchButton';

interface Props {
  t: TranslationDictionary;
  todaySalesInr: number;
  pendingOrdersCount: number;
  lowStockCount: number;
  activeStoresCount: number;
  snacks?: SnackItem[];
  orders?: Order[];
  onQuickRestock?: (snackId: string, addKg: number) => void;
  onDispatchOrder?: (orderId: string) => void;
}

export const AdminDashboardPage: React.FC<Props> = ({
  t,
  todaySalesInr,
  pendingOrdersCount,
  lowStockCount,
  activeStoresCount,
  snacks = [],
  orders = [],
  onQuickRestock,
  onDispatchOrder,
}) => {
  const cards = [
    { label: "Today's Wholesale Sales", value: formatInr(todaySalesInr), accent: 'var(--jn-primary)' },
    { label: 'Pending Store Orders', value: `${pendingOrdersCount} Orders`, accent: '#9A5B00' },
    { label: 'Low Stock Varieties', value: `${lowStockCount} Items`, accent: '#BA1A1A' },
    { label: 'Active Partner Stores', value: `${activeStoresCount} Stores`, accent: '#146C43' },
  ];

  const lowStockItems = snacks.filter((s) => isLowStock(s.availableStockKg, s.lowStockThresholdKg));
  const recentOrders = orders.slice(0, 5);

  return (
    <section className="space-y-6 pb-20 md:pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">{t.navDashboard}</h1>
          <p className="text-xs opacity-70">Jaydev Namkeens Wholesale Hub • Sihunj Chowkdi, Gujarat</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/inventory"
            className="rounded-xl border px-3.5 py-2 text-xs font-semibold"
            style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-lowest)' }}
          >
            Manage Stock
          </Link>
          <Link
            to="/admin/orders"
            className="rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--jn-primary)' }}
          >
            View All Orders
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className="rounded-2xl border p-5 shadow-xs"
            style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
          >
            <p className="text-xs font-medium opacity-70">{c.label}</p>
            <p className="font-mono-num mt-2 text-2xl font-bold" style={{ color: c.accent }}>
              {c.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div
          className="rounded-2xl border p-5 lg:col-span-5"
          style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg">Low Stock Alerts</h2>
            <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ background: '#FFDAD6', color: '#BA1A1A' }}>
              {lowStockItems.length} alert{lowStockItems.length === 1 ? '' : 's'}
            </span>
          </div>
          {lowStockItems.length === 0 ? (
            <p className="text-xs opacity-70">All wholesale snack varieties are above their minimum stock threshold.</p>
          ) : (
            <div className="space-y-3">
              {lowStockItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border p-3"
                  style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-low)' }}
                >
                  <div>
                    <p className="text-sm font-semibold">{item.name}</p>
                    <p className="font-mono-num text-xs opacity-75">
                      {formatWeight(item.packWeightGrams)} • Left: <strong>{item.availableStockKg} kg</strong> (min {item.lowStockThresholdKg} kg)
                    </p>
                  </div>
                  {onQuickRestock && (
                    <button
                      type="button"
                      onClick={() => onQuickRestock(item.id, 10)}
                      className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                      style={{ backgroundColor: 'var(--jn-primary)' }}
                    >
                      +10 kg
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div
          className="rounded-2xl border p-5 lg:col-span-7"
          style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg">Recent Store Orders</h2>
            <Link to="/admin/orders" className="text-xs font-semibold hover:underline" style={{ color: 'var(--jn-primary)' }}>
              See all →
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-xs opacity-70">No store orders recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5"
                  style={{ borderColor: 'var(--jn-outline)' }}
                >
                  <div>
                    <p className="text-sm font-semibold">
                      {o.storeName} <span className="font-mono-num text-xs opacity-60">({o.orderNumber})</span>
                    </p>
                    <p className="font-mono-num text-xs opacity-70">
                      {formatIstTime(o.createdAt)} • {o.totalPacks} packs ({o.totalWeightKg} kg) •{' '}
                      <strong>{formatInr(o.subtotalInr)}</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase" style={{ background: 'var(--jn-surface-low)' }}>
                      {o.status}
                    </span>
                    <MapsDispatchButton address={o.storeAddress} label="Route" />
                    {onDispatchOrder && (o.status === 'pending' || o.status === 'packed') && (
                      <button
                        type="button"
                        onClick={() => onDispatchOrder(o.id)}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                        style={{ backgroundColor: 'var(--jn-primary)' }}
                      >
                        Dispatch
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
