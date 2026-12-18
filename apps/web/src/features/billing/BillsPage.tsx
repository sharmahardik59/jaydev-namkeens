import React, { useMemo, useState } from 'react';
import { formatInr, formatIstTime, type TranslationDictionary } from '@jaydev/i18n';
import { MaterialIcon } from '../../components/common/MaterialIcon';

export interface BillListItem {
  id: string;
  billNumber: string;
  orderId: string;
  orderNumber?: string;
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
  onUpdatePaymentStatus?: (billId: string, nextStatus: 'paid' | 'unpaid' | 'overdue') => void;
  onRefresh: () => void;
}

const STATUS_STYLES: Record<string, { bg: string; fg: string; label: string }> = {
  paid: { bg: '#D1F2E1', fg: '#146C43', label: 'Paid' },
  unpaid: { bg: '#FFE8C2', fg: '#9A5B00', label: 'Unpaid' },
  overdue: { bg: '#FFDAD6', fg: '#BA1A1A', label: 'Overdue' },
};

export const BillsPage: React.FC<Props> = ({
  t,
  bills,
  isAdmin,
  onUpdatePaymentStatus,
  onRefresh,
}) => {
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
          <p className="text-xs opacity-70">
            Simple wholesale bills • Jaydev Namkeens, Sihunj Chowkdi
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold"
          style={{ borderColor: 'var(--jn-outline)', background: 'var(--jn-surface-lowest)' }}
        >
          <MaterialIcon name="refresh" size={16} />
          <span>Refresh Bills</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div
          className="rounded-2xl border p-4"
          style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs opacity-70">Total Billed</p>
            <MaterialIcon name="receipt_long" size={18} className="opacity-60" />
          </div>
          <p className="font-mono-num mt-1 text-2xl font-bold">{formatInr(totals.total)}</p>
        </div>
        <div
          className="rounded-2xl border p-4"
          style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs opacity-70">Settled (Paid)</p>
            <MaterialIcon name="check_circle" size={18} className="text-emerald-700" />
          </div>
          <p className="font-mono-num mt-1 text-2xl font-bold" style={{ color: '#146C43' }}>
            {formatInr(totals.paid)}
          </p>
        </div>
        <div
          className="rounded-2xl border p-4"
          style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs opacity-70">Pending / Overdue</p>
            <MaterialIcon name="account_balance_wallet" size={18} className="text-amber-700" />
          </div>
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
          className="rounded-2xl border p-10 text-center text-sm opacity-75"
          style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
        >
          No wholesale bills match this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((bill) => {
            const st = STATUS_STYLES[bill.paymentStatus] ?? STATUS_STYLES.unpaid;
            return (
              <article
                key={bill.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5"
                style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-sm font-bold">{bill.billNumber}</span>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      style={{ backgroundColor: st.bg, color: st.fg }}
                    >
                      {st.label}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold">{bill.storeName}</p>
                  <p className="text-xs opacity-70">
                    Order {bill.orderNumber || bill.orderId} • {formatIstTime(bill.issuedAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <p className="font-mono-num text-lg font-bold" style={{ color: 'var(--jn-primary)' }}>
                    {formatInr(bill.grandTotalInr)}
                  </p>
                  {isAdmin && onUpdatePaymentStatus && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePaymentStatus(
                          bill.id,
                          bill.paymentStatus === 'paid' ? 'unpaid' : 'paid'
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
                      style={{
                        backgroundColor: bill.paymentStatus === 'paid' ? '#9A5B00' : '#146C43',
                      }}
                    >
                      <MaterialIcon
                        name={bill.paymentStatus === 'paid' ? 'undo' : 'check_circle'}
                        size={14}
                      />
                      <span>{bill.paymentStatus === 'paid' ? 'Mark Unpaid' : 'Mark Paid'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedBill(bill)}
                    className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold"
                    style={{ borderColor: 'var(--jn-outline)' }}
                  >
                    <MaterialIcon name="print" size={14} />
                    <span>Preview</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Printable Wholesale Bill Preview Modal */}
      {selectedBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            className="w-full max-w-lg space-y-4 rounded-2xl border p-6 shadow-xl"
            style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
          >
            <div className="flex items-start justify-between border-b pb-3" style={{ borderColor: 'var(--jn-outline)' }}>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--jn-primary)' }}>
                  Jaydev Namkeens • Sihunj Chowkdi, Gujarat
                </p>
                <h2 className="font-display text-2xl">{selectedBill.billNumber}</h2>
              </div>
              <button type="button" onClick={() => setSelectedBill(null)}>
                <MaterialIcon name="close" size={20} />
              </button>
            </div>
            <div className="space-y-1 text-sm">
              <p className="font-semibold">{selectedBill.storeName}</p>
              <p className="text-xs opacity-75">
                {selectedBill.storeAddress} • {selectedBill.storePhone}
              </p>
              <p className="text-xs opacity-70">
                Order {selectedBill.orderNumber || selectedBill.orderId} • Issued{' '}
                {formatIstTime(selectedBill.issuedAt)}
              </p>
            </div>
            <div className="rounded-xl p-4" style={{ background: 'var(--jn-surface-low)' }}>
              <div className="flex items-center justify-between text-xs opacity-75">
                <span>Tax Mode</span>
                <span>
                  {selectedBill.taxEnabled ? 'GST Enabled' : 'Simple Wholesale Bill (Non-GST)'}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="font-semibold">Grand Total</span>
                <span className="font-mono-num text-xl font-bold" style={{ color: 'var(--jn-primary)' }}>
                  {formatInr(selectedBill.grandTotalInr)}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--jn-primary)' }}
              >
                <MaterialIcon name="print" size={16} />
                <span>Print Bill</span>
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
