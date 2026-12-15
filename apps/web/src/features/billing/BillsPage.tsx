import React, { useMemo, useState } from 'react';
import { formatInr, formatIstTime, type TranslationDictionary } from '@jaydev/i18n';

export interface BillListItem {
  id: string;
  billNumber: string;
  orderId: string;
  storeId: string;
  storeName: string;
  storeAddress: string;
  storePhone: string;
  subtotalInr: number;
  grandTotalInr: number;
  taxEnabled?: boolean | number;
  paymentStatus: 'unpaid' | 'paid' | 'overdue';
  issuedAt: string;
}

interface Props {
  t: TranslationDictionary;
  bills: BillListItem[];
  isAdmin: boolean;
  onRefresh: () => void;
}

const STATUS_STYLES: Record<string, { bg: string; fg: string; label: string }> = {
  paid: { bg: '#D1F2E1', fg: '#146C43', label: 'Paid' },
  unpaid: { bg: '#FFE8C2', fg: '#9A5B00', label: 'Unpaid' },
  overdue: { bg: '#FFDAD6', fg: '#BA1A1A', label: 'Overdue' },
};

export const BillsPage: React.FC<Props> = ({ t, bills, isAdmin, onRefresh }) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'unpaid' | 'overdue'>('all');
  const [selectedBill, setSelectedBill] = useState<BillListItem | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bills.filter((b) => {
      if (statusFilter !== 'all' && b.paymentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        b.billNumber.toLowerCase().includes(q) ||
        b.storeName.toLowerCase().includes(q) ||
        b.storeAddress.toLowerCase().includes(q)
      );
    });
  }, [bills, query, statusFilter]);

  const totals = useMemo(() => {
    const total = bills.reduce((s, b) => s + Number(b.grandTotalInr || 0), 0);
    const paid = bills
      .filter((b) => b.paymentStatus === 'paid')
      .reduce((s, b) => s + Number(b.grandTotalInr || 0), 0);
    const outstanding = total - paid;
    return { total, paid, outstanding };
  }, [bills]);

  return (
    <section className="space-y-6 pb-20 md:pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">{isAdmin ? t.navBills : t.navMyBills}</h1>
          <p className="text-xs opacity-70">Simple wholesale bills • Jaydev Namkeens, Sihunj Chowkdi</p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="rounded-xl border px-4 py-2 text-xs font-semibold"
          style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-lowest)' }}
        >
          Refresh Bills
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border p-4" style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}>
          <p className="text-xs opacity-70">Total Billed</p>
          <p className="font-mono-num mt-1 text-2xl font-bold">{formatInr(totals.total)}</p>
        </div>
        <div className="rounded-2xl border p-4" style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}>
          <p className="text-xs opacity-70">Settled (Paid)</p>
          <p className="font-mono-num mt-1 text-2xl font-bold" style={{ color: '#146C43' }}>
            {formatInr(totals.paid)}
          </p>
        </div>
        <div className="rounded-2xl border p-4" style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}>
          <p className="text-xs opacity-70">Pending / Overdue</p>
          <p className="font-mono-num mt-1 text-2xl font-bold" style={{ color: '#9A5B00' }}>
            {formatInr(totals.outstanding)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search bill number or store..."
          className="min-w-[220px] flex-1 rounded-xl border px-3.5 py-2 text-sm"
          style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-lowest)' }}
        />
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'paid', 'unpaid', 'overdue'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className="rounded-xl px-3 py-1.5 text-xs font-semibold capitalize"
              style={
                statusFilter === st
                  ? { background: 'var(--jn-primary)', color: '#FFFFFF' }
                  : { background: 'var(--jn-surface-low)', color: 'var(--jn-on-surface)' }
              }
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          className="rounded-2xl border p-8 text-center text-sm opacity-75"
          style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
        >
          No wholesale bills match your filter yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((bill) => {
            const st = STATUS_STYLES[bill.paymentStatus] ?? STATUS_STYLES.unpaid;
            return (
              <div
                key={bill.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border p-5"
                style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono-num text-sm font-bold">{bill.billNumber}</p>
                    <p className="mt-0.5 text-base font-semibold">{bill.storeName}</p>
                    <p className="text-xs opacity-70">
                      {bill.storeAddress} • {bill.storePhone}
                    </p>
                  </div>
                  <span
                    className="rounded-full px-2.5 py-1 text-xs font-semibold"
                    style={{ backgroundColor: st.bg, color: st.fg }}
                  >
                    {st.label}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t pt-3" style={{ borderColor: 'var(--jn-outline)' }}>
                  <div>
                    <p className="text-xs opacity-65">{formatIstTime(bill.issuedAt)}</p>
                    <p className="font-mono-num text-xl font-bold" style={{ color: 'var(--jn-primary)' }}>
                      {formatInr(bill.grandTotalInr)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedBill(bill)}
                    className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                    style={{ backgroundColor: 'var(--jn-primary)' }}
                  >
                    View / Print Receipt
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            className="w-full max-w-lg rounded-3xl border p-6 shadow-xl"
            style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
          >
            <div className="flex items-start justify-between border-b pb-4" style={{ borderColor: 'var(--jn-outline)' }}>
              <div>
                <h2 className="font-display text-2xl">Jaydev Namkeens</h2>
                <p className="text-xs opacity-75">Wholesale Hub • Sihunj Chowkdi, Gujarat, India</p>
              </div>
              <div className="text-right">
                <p className="font-mono-num text-sm font-bold">{selectedBill.billNumber}</p>
                <p className="text-xs opacity-70">{formatIstTime(selectedBill.issuedAt)}</p>
              </div>
            </div>

            <div className="mt-4 space-y-1 text-sm">
              <p className="font-semibold">Billed To: {selectedBill.storeName}</p>
              <p className="text-xs opacity-75">{selectedBill.storeAddress}</p>
              <p className="text-xs opacity-75">Phone: {selectedBill.storePhone}</p>
            </div>

            <div
              className="mt-5 flex items-center justify-between rounded-2xl p-4"
              style={{ background: 'var(--jn-surface-low)' }}
            >
              <div>
                <p className="text-xs opacity-70">Wholesale Bill Total (Non-GST)</p>
                <p className="text-xs opacity-60">Status: {selectedBill.paymentStatus.toUpperCase()}</p>
              </div>
              <p className="font-mono-num text-2xl font-bold" style={{ color: 'var(--jn-primary)' }}>
                {formatInr(selectedBill.grandTotalInr)}
              </p>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--jn-primary)' }}
              >
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setSelectedBill(null)}
                className="rounded-xl border px-4 py-2 text-xs font-semibold"
                style={{ borderColor: 'var(--jn-outline)' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
