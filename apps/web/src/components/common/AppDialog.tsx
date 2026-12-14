import React from 'react';

interface Props {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const AppDialog: React.FC<Props> = ({
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive,
  onConfirm,
  onCancel,
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
    <div className="w-full max-w-md rounded-2xl border p-6 shadow-xl" style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}>
      <h2 className="font-display text-xl">{title}</h2>
      <p className="mt-2 text-sm opacity-80">{message}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={onCancel} className="rounded-xl border px-4 py-2 text-sm font-medium" style={{ borderColor: 'var(--jn-outline)' }}>
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="rounded-xl px-4 py-2 text-sm font-semibold text-white"
          style={{ backgroundColor: destructive ? '#BA1A1A' : 'var(--jn-primary)' }}
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </div>
);
