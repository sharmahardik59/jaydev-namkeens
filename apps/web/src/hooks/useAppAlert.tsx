import React, { createContext, useCallback, useContext, useState } from 'react';
import { AppDialog } from '../components/common/AppDialog';
import { AppToast } from '../components/common/AppToast';

interface DialogState {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}

interface AlertContextValue {
  showConfirm: (dialog: DialogState) => void;
  showToast: (message: string, tone?: 'success' | 'warning' | 'error') => void;
}

const AlertContext = createContext<AlertContextValue | null>(null);

export const AppAlertProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'warning' | 'error' } | null>(null);

  const showConfirm = useCallback((next: DialogState) => setDialog(next), []);
  const showToast = useCallback((message: string, tone: 'success' | 'warning' | 'error' = 'success') => {
    setToast({ message, tone });
    window.setTimeout(() => setToast(null), 3200);
  }, []);

  return (
    <AlertContext.Provider value={{ showConfirm, showToast }}>
      {children}
      {dialog && (
        <AppDialog
          title={dialog.title}
          message={dialog.message}
          confirmLabel={dialog.confirmLabel}
          cancelLabel={dialog.cancelLabel ?? 'Cancel'}
          destructive={dialog.destructive}
          onCancel={() => setDialog(null)}
          onConfirm={() => {
            const fn = dialog.onConfirm;
            setDialog(null);
            fn();
          }}
        />
      )}
      {toast && <AppToast message={toast.message} tone={toast.tone} />}
    </AlertContext.Provider>
  );
};

export function useAppAlert(): AlertContextValue {
  const ctx = useContext(AlertContext);
  if (!ctx) throw new Error('useAppAlert must be used within AppAlertProvider');
  return ctx;
}
