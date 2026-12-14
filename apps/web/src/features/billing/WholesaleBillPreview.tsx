import React from 'react';
import type { WholesaleBill } from '@jaydev/domain';
import { formatInr, formatIstTime, formatWeight } from '@jaydev/i18n';

export const WholesaleBillPreview: React.FC<{ bill: WholesaleBill }> = ({ bill }) => (
  <div className="rounded-2xl border p-6 shadow-sm" style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}>
    <div className="flex items-start justify-between border-b pb-4" style={{ borderColor: 'var(--jn-outline)' }}>
      <div>
        <h2 className="font-display text-2xl">Jaydev Namkeens</h2>
        <p className="text-xs opacity-75">Sihunj Chowkdi, Gujarat, India</p>
      </div>
      <div className="text-right">
        <p className="font-mono-num text-sm font-semibold">{bill.billNumber}</p>
        <p className="text-xs opacity-75">{formatIstTime(bill.issuedAt)}</p>
      </div>
    </div>
    <div className="mt-4 text-sm">
      <p className="font-semibold">Billed To: {bill.storeName}</p>
      <p className="text-xs opacity-75">{bill.storeAddress} • {bill.storePhone}</p>
    </div>
    <table className="mt-4 w-full text-left text-sm">
      <thead className="border-b text-xs uppercase opacity-70" style={{ borderColor: 'var(--jn-outline)' }}>
        <tr>
          <th className="py-2">Snack Item</th>
          <th className="py-2">Pack</th>
          <th className="py-2 text-right">Qty</th>
          <th className="py-2 text-right">Rate</th>
          <th className="py-2 text-right">Amount</th>
        </tr>
      </thead>
      <tbody>
        {bill.items.map((item) => (
          <tr key={`${item.snackId}-${item.packWeightGrams}`} className="border-b" style={{ borderColor: 'var(--jn-outline)' }}>
            <td className="py-2">{item.snackName}</td>
            <td className="font-mono-num py-2">{formatWeight(item.packWeightGrams)}</td>
            <td className="font-mono-num py-2 text-right">{item.quantityPacks}</td>
            <td className="font-mono-num py-2 text-right">{formatInr(item.unitPriceInr)}</td>
            <td className="font-mono-num py-2 text-right font-semibold">{formatInr(item.lineTotalInr)}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <div className="mt-4 flex justify-end">
      <div className="text-right">
        <p className="text-xs opacity-75">Grand Total</p>
        <p className="font-mono-num text-2xl font-bold">{formatInr(bill.grandTotalInr)}</p>
      </div>
    </div>
  </div>
);
