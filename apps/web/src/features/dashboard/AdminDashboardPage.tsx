import React from 'react';
import { formatInr } from '@jaydev/i18n';
import type { TranslationDictionary } from '@jaydev/i18n';

interface Props {
  t: TranslationDictionary;
  todaySalesInr: number;
  pendingOrdersCount: number;
  lowStockCount: number;
  activeStoresCount: number;
}

export const AdminDashboardPage: React.FC<Props> = ({
  t,
  todaySalesInr,
  pendingOrdersCount,
  lowStockCount,
  activeStoresCount,
}) => {
  const cards = [
    { label: "Today's Wholesale Sales", value: formatInr(todaySalesInr) },
    { label: 'Pending Store Orders', value: `${pendingOrdersCount} Orders` },
    { label: 'Low Stock Varieties', value: `${lowStockCount} Items` },
    { label: 'Active Partner Stores', value: `${activeStoresCount} Stores` },
  ];

  return (
    <section className="space-y-6">
      <h1 className="font-display text-3xl">{t.navDashboard}</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border p-5" style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}>
            <p className="text-xs font-medium opacity-70">{c.label}</p>
            <p className="font-mono-num mt-2 text-2xl font-semibold">{c.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
};
