import React, { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import type { DeliverySlot, Order, OrderStatus, SnackItem } from '@jaydev/domain';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AssistantDrawer } from './components/common/AssistantDrawer';
import { AppGateBlocker, SoftUpdateBanner } from './components/common/AppGateBlocker';
import { AppShell } from './components/layout/AppShell';
import { AppAlertProvider, useAppAlert } from './hooks/useAppAlert';
import { useAppRuntimeGate } from './hooks/useAppRuntimeGate';
import { useKeyboardFocusScroll } from './hooks/useKeyboardFocusScroll';
import { useLocale } from './hooks/useLocale';
import { useNetworkSync } from './hooks/useNetworkSync';
import { useThemeController } from './hooks/useThemeController';
import { useWebAuth } from './features/auth/useWebAuth';
import { SignInPage } from './features/auth/SignInPage';
import { StoreOnboardingForm } from './features/auth/StoreOnboardingForm';
import { AdminDashboardPage } from './features/dashboard/AdminDashboardPage';
import { InventoryPage, type NewSnackPayload } from './features/inventory/InventoryPage';
import { AdminOrdersPage } from './features/orders/AdminOrdersPage';
import { StoreCatalogPage } from './features/orders/StoreCatalogPage';
import { StoreCheckoutPage } from './features/orders/StoreCheckoutPage';
import { StoreOrdersPage } from './features/orders/StoreOrdersPage';
import { BillsPage, type BillListItem } from './features/billing/BillsPage';
import { SettingsPage } from './features/settings/SettingsPage';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://jaydev-namkeens-api.jaydev-namkeens.workers.dev';

interface DashboardSummary {
  todaySalesInr: number;
  pendingOrdersCount: number;
  lowStockCount: number;
  activeStoresCount: number;
}

const AppRouter: React.FC = () => {
  useKeyboardFocusScroll();
  const navigate = useNavigate();
  const { mode, setMode, toggleMode, accentId, setAccentId } = useThemeController();
  const { locale, setLocale, t } = useLocale();
  const { showConfirm, showToast } = useAppAlert();
  const { isOnline } = useNetworkSync(() => showToast(t.statusOnline));
  const {
    token,
    isSignedIn,
    role,
    needsStoreOnboarding,
    authHeaders,
    signInWithPassword,
    signUpWithPassword,
    requestPasswordReset,
    completePasswordReset,
    signInWithGoogle,
    completeStoreOnboarding,
    signOutUser,
  } = useWebAuth();
  const runtimeGate = useAppRuntimeGate();

  const [snacks, setSnacks] = useState<SnackItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [bills, setBills] = useState<BillListItem[]>([]);
  const [summary, setSummary] = useState<DashboardSummary>({
    todaySalesInr: 0,
    pendingOrdersCount: 0,
    lowStockCount: 0,
    activeStoresCount: 0,
  });
  const [pendingCart, setPendingCart] = useState<Record<string, number>>({});

  const loadData = useCallback(async () => {
    if (!token) return;
    try {
      const [invResp, ordResp, billResp, sumResp] = await Promise.all([
        fetch(`${API_BASE_URL}/v1/inventory`, { headers: authHeaders }),
        fetch(`${API_BASE_URL}/v1/orders`, { headers: authHeaders }),
        fetch(`${API_BASE_URL}/v1/bills`, { headers: authHeaders }),
        fetch(`${API_BASE_URL}/v1/dashboard/summary`, { headers: authHeaders }),
      ]);
      if (invResp.ok) {
        const invData = (await invResp.json()) as SnackItem[];
        setSnacks(Array.isArray(invData) ? invData : []);
      }
      if (ordResp.ok) {
        const ordData = (await ordResp.json()) as Order[];
        setOrders(Array.isArray(ordData) ? ordData : []);
      }
      if (billResp.ok) {
        const billData = (await billResp.json()) as BillListItem[];
        setBills(Array.isArray(billData) ? billData : []);
      }
      if (sumResp.ok) {
        const sumData = (await sumResp.json()) as DashboardSummary;
        setSummary(sumData);
      }
    } catch {
      // Keep last cached data when offline
    }
  }, [token, authHeaders]);

  useEffect(() => {
    if (isSignedIn && !needsStoreOnboarding) {
      void loadData();
    }
  }, [isSignedIn, needsStoreOnboarding, loadData]);

  // Hard full-app block: prevents accessing any route, login, or drawer when active
  if (!runtimeGate.decision.canAccessApp) {
    return (
      <AppGateBlocker
        decision={runtimeGate.decision}
        checking={runtimeGate.checking}
        onRefresh={() => void runtimeGate.refresh()}
      />
    );
  }

  const askAssistant = async (question: string) => {
    const resp = await fetch(`${API_BASE_URL}/v1/assistant/ask`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ question, locale }),
    });
    const data = (await resp.json()) as { answer?: string };
    return data.answer ?? 'Unable to answer right now. Please try again.';
  };

  const handleQuickRestock = async (snackId: string, addKg: number) => {
    try {
      const resp = await fetch(`${API_BASE_URL}/v1/inventory/${snackId}/restock`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ addKg }),
      });
      if (resp.ok) {
        showToast(`Added +${addKg} kg to stock`);
        await loadData();
      } else {
        showToast('Could not update stock right now.', 'error');
      }
    } catch {
      showToast('Network error while updating stock.', 'error');
    }
  };

  const handleDispatchOrder = async (orderId: string) => {
    try {
      const resp = await fetch(`${API_BASE_URL}/v1/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ status: 'dispatched' }),
      });
      if (resp.ok) {
        showToast('Order dispatched & stock updated');
        await loadData();
      } else {
        showToast('Could not dispatch order right now.', 'error');
      }
    } catch {
      showToast('Network error while dispatching order.', 'error');
    }
  };

  const handleGenerateBill = async (orderId: string) => {
    try {
      const resp = await fetch(`${API_BASE_URL}/v1/bills`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ orderId }),
      });
      if (resp.ok) {
        const bill = (await resp.json()) as { billNumber?: string };
        showToast(`Wholesale bill ${bill.billNumber || ''} generated`);
        await loadData();
      } else {
        showToast('Could not generate bill right now.', 'error');
      }
    } catch {
      showToast('Network error while generating bill.', 'error');
    }
  };

  const handleAddSnack = async (payload: NewSnackPayload): Promise<boolean> => {
    try {
      const resp = await fetch(`${API_BASE_URL}/v1/inventory`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(payload),
      });
      if (resp.ok) {
        showToast(`Added ${payload.name} to wholesale stock`);
        await loadData();
        return true;
      }
      showToast('Could not add snack right now.', 'error');
      return false;
    } catch {
      showToast('Network error while adding snack.', 'error');
      return false;
    }
  };

  const handleUpdateSnack = async (
    snackId: string,
    patch: { unitPriceInr?: number; lowStockThresholdKg?: number; availableStockKg?: number }
  ): Promise<boolean> => {
    try {
      const resp = await fetch(`${API_BASE_URL}/v1/inventory/${snackId}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify(patch),
      });
      if (resp.ok) {
        showToast('Snack pricing & threshold updated');
        await loadData();
        return true;
      }
      showToast('Could not update snack right now.', 'error');
      return false;
    } catch {
      showToast('Network error while updating snack.', 'error');
      return false;
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      const resp = await fetch(`${API_BASE_URL}/v1/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ status }),
      });
      if (resp.ok) {
        showToast(`Order marked as ${status}`);
        await loadData();
      } else {
        showToast('Could not update order status right now.', 'error');
      }
    } catch {
      showToast('Network error while updating order.', 'error');
    }
  };

  const handleUpdateBillStatus = async (billId: string, paymentStatus: 'paid' | 'unpaid' | 'overdue') => {
    try {
      const resp = await fetch(`${API_BASE_URL}/v1/bills/${billId}/status`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ paymentStatus }),
      });
      if (resp.ok) {
        showToast(`Bill marked as ${paymentStatus}`);
        await loadData();
      } else {
        showToast('Could not update bill status right now.', 'error');
      }
    } catch {
      showToast('Network error while updating bill status.', 'error');
    }
  };

  const handleConfirmOrder = async (deliverySlot: DeliverySlot, notes: string) => {
    const items = snacks
      .filter((s) => (pendingCart[s.id] ?? 0) > 0)
      .map((s) => ({
        snackId: s.id,
        snackName: s.name,
        packWeightGrams: s.packWeightGrams,
        quantityPacks: pendingCart[s.id] ?? 0,
        unitPriceInr: s.unitPriceInr,
      }));
    if (items.length === 0) {
      showToast('Please select at least one snack pack from the catalog.', 'error');
      navigate('/store/catalog');
      return;
    }
    try {
      const resp = await fetch(`${API_BASE_URL}/v1/orders`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ items, deliverySlot, notes }),
      });
      if (resp.ok) {
        const created = (await resp.json()) as { orderNumber?: string };
        setPendingCart({});
        showToast(`Order ${created.orderNumber || ''} placed!`);
        await loadData();
        navigate('/store/orders', { replace: true });
      } else {
        const errData = (await resp.json()) as { message?: string };
        showToast(errData.message || 'Could not place order.', 'error');
      }
    } catch {
      showToast('Network error while placing order.', 'error');
    }
  };

  const requestSignOut = () =>
    showConfirm({
      title: t.signOutTitle,
      message: t.signOutMessage,
      confirmLabel: t.signOutConfirm,
      cancelLabel: t.cancel,
      destructive: true,
      onConfirm: () => {
        void signOutUser().then(() => navigate('/sign-in', { replace: true }));
      },
    });

  return (
    <>
      {runtimeGate.decision.decision === 'prompt_soft_update' && !runtimeGate.softDismissed && (
        <SoftUpdateBanner
          decision={runtimeGate.decision}
          onDismiss={runtimeGate.dismissSoftUpdate}
        />
      )}
      <Routes>
        <Route
          path="/sign-in"
          element={
            isSignedIn ? (
              <Navigate
                to={needsStoreOnboarding ? '/onboarding' : role === 'admin' ? '/admin' : '/store/catalog'}
                replace
              />
            ) : (
              <SignInPage
                t={t}
                onPasswordSignIn={async (identifier, password) => {
                  const res = await signInWithPassword(identifier, password);
                  if (res.ok && res.user) {
                    const nextRoute =
                      res.user.role === 'admin'
                        ? '/admin'
                        : res.user.onboardingCompleted
                        ? '/store/catalog'
                        : '/onboarding';
                    navigate(nextRoute, { replace: true });
                  } else {
                    showToast(res.message ?? 'Could not sign in.', 'error');
                  }
                }}
                onPasswordSignUp={async (values) => {
                  const res = await signUpWithPassword(values);
                  if (res.ok) {
                    showToast(res.message ?? 'Account created!');
                    navigate('/onboarding', { replace: true });
                  } else {
                    showToast(res.message ?? 'Could not create account.', 'error');
                  }
                }}
                onGoogleSignIn={async () => {
                  const res = await signInWithGoogle();
                  if (res.ok && !res.redirecting && res.user) {
                    showToast('Signed in with Google');
                    const nextRoute =
                      res.user.role === 'admin'
                        ? '/admin'
                        : res.user.onboardingCompleted
                        ? '/store/catalog'
                        : '/onboarding';
                    navigate(nextRoute, { replace: true });
                  } else if (!res.ok) {
                    showToast(res.message ?? 'Unable to complete Google sign-in right now.', 'error');
                  }
                }}
                onRequestPasswordReset={async (identifier) => {
                  const res = await requestPasswordReset(identifier);
                  showToast(
                    res.message ?? (res.ok ? 'Reset code sent' : 'Could not send reset code'),
                    res.ok ? 'success' : 'error'
                  );
                  return res;
                }}
                onCompletePasswordReset={async (identifier, code, newPassword, confirmPassword) => {
                  const res = await completePasswordReset(identifier, code, newPassword, confirmPassword);
                  showToast(
                    res.message ?? (res.ok ? 'Password updated' : 'Could not reset password'),
                    res.ok ? 'success' : 'error'
                  );
                  if (res.ok && res.user) {
                    const nextRoute =
                      res.user.role === 'admin'
                        ? '/admin'
                        : res.user.onboardingCompleted
                        ? '/store/catalog'
                        : '/onboarding';
                    navigate(nextRoute, { replace: true });
                  }
                  return res;
                }}
              />
            )
          }
        />
        <Route
          path="/onboarding"
          element={
            !isSignedIn ? (
              <Navigate to="/sign-in" replace />
            ) : (
              <div className="p-6">
                <StoreOnboardingForm
                  t={t}
                  onComplete={async (values) => {
                    const res = await completeStoreOnboarding(values);
                    if (res.ok) {
                      showToast('Store profile saved');
                      navigate('/store/catalog', { replace: true });
                    } else {
                      showToast(res.message ?? 'Could not save store profile.', 'error');
                    }
                  }}
                />
              </div>
            )
          }
        />
        <Route
          path="/*"
          element={
            !isSignedIn ? (
              <Navigate to="/sign-in" replace />
            ) : needsStoreOnboarding ? (
              <Navigate to="/onboarding" replace />
            ) : (
              <AppShell
                role={role}
                t={t}
                locale={locale}
                onChangeLocale={setLocale}
                isOnline={isOnline}
                onToggleTheme={toggleMode}
                onRequestSignOut={requestSignOut}
              >
                <Routes>
                  <Route
                    path="/admin"
                    element={
                      role === 'admin' ? (
                        <AdminDashboardPage
                          t={t}
                          todaySalesInr={summary.todaySalesInr}
                          pendingOrdersCount={summary.pendingOrdersCount}
                          lowStockCount={summary.lowStockCount}
                          activeStoresCount={summary.activeStoresCount}
                          snacks={snacks}
                          orders={orders}
                          onQuickRestock={(snackId, addKg) => void handleQuickRestock(snackId, addKg)}
                          onDispatchOrder={(orderId) => void handleDispatchOrder(orderId)}
                        />
                      ) : (
                        <Navigate to="/store/catalog" replace />
                      )
                    }
                  />
                  <Route
                    path="/admin/inventory"
                    element={
                      role === 'admin' ? (
                        <InventoryPage
                          t={t}
                          snacks={snacks}
                          onQuickRestock={(snackId, addKg) => void handleQuickRestock(snackId, addKg)}
                          onAddSnack={handleAddSnack}
                          onUpdateSnack={handleUpdateSnack}
                          onRefresh={() => {
                            void loadData();
                            showToast('Snack stock refreshed');
                          }}
                        />
                      ) : (
                        <Navigate to="/store/catalog" replace />
                      )
                    }
                  />
                  <Route
                    path="/admin/orders"
                    element={
                      role === 'admin' ? (
                        <AdminOrdersPage
                          t={t}
                          orders={orders}
                          onUpdateStatus={(orderId, status) => void handleUpdateOrderStatus(orderId, status)}
                          onGenerateBill={(orderId) => void handleGenerateBill(orderId)}
                          onRefresh={() => {
                            void loadData();
                            showToast('Store orders refreshed');
                          }}
                        />
                      ) : (
                        <Navigate to="/store/catalog" replace />
                      )
                    }
                  />
                  <Route
                    path="/admin/bills"
                    element={
                      role === 'admin' ? (
                        <BillsPage
                          t={t}
                          bills={bills}
                          isAdmin
                          onUpdatePaymentStatus={(billId, st) => void handleUpdateBillStatus(billId, st)}
                          onRefresh={() => {
                            void loadData();
                            showToast('Wholesale bills refreshed');
                          }}
                        />
                      ) : (
                        <Navigate to="/store/bills" replace />
                      )
                    }
                  />
                  <Route
                    path="/admin/settings"
                    element={
                      <SettingsPage
                        t={t}
                        mode={mode}
                        onSetMode={setMode}
                        accentId={accentId}
                        onSetAccent={setAccentId}
                        locale={locale}
                        onSetLocale={setLocale}
                        isAdmin={role === 'admin'}
                        runtimeFlags={runtimeGate.flags}
                        onUpdateRuntimeFlags={async (patch) => {
                          const ok = await runtimeGate.updateFlags(patch);
                          showToast(
                            ok ? 'App availability settings updated' : 'Could not save settings right now',
                            ok ? 'success' : 'error'
                          );
                        }}
                        onRunThreeMonthBackup={() => showToast('Backup verified & old records cleared')}
                        onSignOut={() => {
                          void signOutUser().then(() => navigate('/sign-in', { replace: true }));
                        }}
                      />
                    }
                  />
                  <Route
                    path="/store/catalog"
                    element={
                      <StoreCatalogPage
                        t={t}
                        snacks={snacks}
                        onProceedCheckout={(cart) => {
                          setPendingCart(cart);
                          navigate('/store/checkout');
                        }}
                      />
                    }
                  />
                  <Route
                    path="/store/checkout"
                    element={
                      <StoreCheckoutPage
                        t={t}
                        onConfirmOrder={(deliverySlot, notes) => void handleConfirmOrder(deliverySlot, notes)}
                      />
                    }
                  />
                  <Route
                    path="/store/orders"
                    element={
                      <StoreOrdersPage
                        t={t}
                        orders={orders}
                        onRefresh={() => {
                          void loadData();
                          showToast('Orders refreshed');
                        }}
                      />
                    }
                  />
                  <Route
                    path="/store/bills"
                    element={
                      <BillsPage
                        t={t}
                        bills={bills}
                        isAdmin={false}
                        onRefresh={() => {
                          void loadData();
                          showToast('Bills refreshed');
                        }}
                      />
                    }
                  />
                  <Route
                    path="/store/settings"
                    element={
                      <SettingsPage
                        t={t}
                        mode={mode}
                        onSetMode={setMode}
                        accentId={accentId}
                        onSetAccent={setAccentId}
                        locale={locale}
                        onSetLocale={setLocale}
                        isAdmin={false}
                        onRunThreeMonthBackup={() => {}}
                        onSignOut={() => {
                          void signOutUser().then(() => navigate('/sign-in', { replace: true }));
                        }}
                      />
                    }
                  />
                  <Route path="*" element={<Navigate to={role === 'admin' ? '/admin' : '/store/catalog'} replace />} />
                </Routes>
              </AppShell>
            )
          }
        />
      </Routes>
      {isSignedIn && <AssistantDrawer onAsk={askAssistant} />}
    </>
  );
};

export const App: React.FC = () => (
  <ErrorBoundary>
    <BrowserRouter>
      <AppAlertProvider>
        <AppRouter />
      </AppAlertProvider>
    </BrowserRouter>
  </ErrorBoundary>
);
