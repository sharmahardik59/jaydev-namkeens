import React, { Component, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { Order, SnackItem } from '@jaydev/domain';
import { DICTIONARIES, formatInr, formatWeight } from '@jaydev/i18n';
import { useMobileAuth } from './auth/useMobileAuth';
import { useBiometricLock } from './auth/useBiometricLock';
import { useAppRuntimeGate } from './hooks/useAppRuntimeGate';
import { useNetworkSync } from './hooks/useNetworkSync';
import { useThemeController } from './hooks/useThemeController';
import { initNotifications } from './services/notifications';
import { AppDialog } from './components/common/AppDialog';
import { AppGateBlocker, SoftUpdateBanner } from './components/common/AppGateBlocker';
import { KeyboardSafeScreen } from './components/common/KeyboardSafeScreen';
import { ReachabilityBar } from './components/common/ReachabilityBar';
import { SignInScreen } from './features/auth/SignInScreen';
import { StoreOnboardingScreen } from './features/auth/StoreOnboardingScreen';
import { PaginatedOrdersList } from './features/orders/PaginatedOrdersList';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL || 'https://jaydev-namkeens-api.jaydev-namkeens.workers.dev';

class MobileErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={styles.centerScreen}>
          <Text style={styles.errorTitle}>Jaydev Namkeens</Text>
          <Text style={styles.errorBody}>Something went wrong while opening the app.</Text>
          <Text style={styles.errorDetail}>{this.state.message}</Text>
          <Pressable
            onPress={() => this.setState({ hasError: false, message: '' })}
            style={styles.retryBtn}
          >
            <Text style={styles.retryBtnText}>Try Again</Text>
          </Pressable>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

const MobileContent: React.FC = () => {
  const { theme } = useThemeController();
  const auth = useMobileAuth();
  const { isOnline } = useNetworkSync();
  const biometric = useBiometricLock();
  const runtimeGate = useAppRuntimeGate();
  const t = DICTIONARIES.en;

  const [activeTab, setActiveTab] = useState<'catalog' | 'orders'>('catalog');
  const [snacks, setSnacks] = useState<SnackItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!auth.token) return;
    setRefreshing(true);
    try {
      const [invResp, ordResp] = await Promise.all([
        fetch(`${API_BASE_URL}/v1/inventory`, { headers: auth.authHeaders }),
        fetch(`${API_BASE_URL}/v1/orders`, { headers: auth.authHeaders }),
      ]);
      if (invResp.ok) {
        const invData = (await invResp.json()) as SnackItem[];
        setSnacks(Array.isArray(invData) ? invData : []);
      }
      if (ordResp.ok) {
        const ordData = (await ordResp.json()) as Order[];
        setOrders(Array.isArray(ordData) ? ordData : []);
      }
    } catch {
      // Retain last loaded data when offline
    } finally {
      setRefreshing(false);
    }
  }, [auth.token, auth.authHeaders]);

  useEffect(() => {
    if (auth.isSignedIn && !auth.needsStoreOnboarding) {
      void loadData();
    }
  }, [auth.isSignedIn, auth.needsStoreOnboarding, loadData]);

  useEffect(() => {
    if (!runtimeGate.decision.canAccessApp) return;
    let cleanup: (() => void) | undefined;
    void initNotifications()
      .then((fn) => {
        cleanup = fn;
      })
      .catch(() => {});
    return () => cleanup?.();
  }, [runtimeGate.decision.canAccessApp]);

  // Hard full-app block BEFORE any screens so nothing is reachable when maintenance/update is active
  if (!runtimeGate.decision.canAccessApp) {
    return (
      <AppGateBlocker
        decision={runtimeGate.decision}
        checking={runtimeGate.checking}
        primaryColor={theme.colors.primary}
        backgroundColor={theme.colors.background}
        surfaceColor={theme.colors.surfaceLowest}
        textColor={theme.colors.onSurface}
        onRefresh={() => void runtimeGate.refresh()}
      />
    );
  }

  if (auth.hydrating) {
    return (
      <SafeAreaView style={[styles.centerScreen, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Opening Jaydev Namkeens...</Text>
      </SafeAreaView>
    );
  }

  const placeOrderFromCart = async () => {
    const items = snacks
      .filter((s) => (cart[s.id] ?? 0) > 0)
      .map((s) => ({
        snackId: s.id,
        snackName: s.name,
        packWeightGrams: s.packWeightGrams,
        quantityPacks: cart[s.id] ?? 0,
        unitPriceInr: s.unitPriceInr,
      }));
    if (items.length === 0) {
      Alert.alert('Select Snacks', 'Add at least one snack pack before placing an order.');
      return;
    }
    try {
      const resp = await fetch(`${API_BASE_URL}/v1/orders`, {
        method: 'POST',
        headers: auth.authHeaders,
        body: JSON.stringify({ items, deliverySlot: 'tomorrow_morning' }),
      });
      const data = (await resp.json()) as { orderNumber?: string; message?: string };
      if (resp.ok) {
        setCart({});
        Alert.alert('Order Placed', `Order ${data.orderNumber || ''} has been submitted to Sihunj Chowkdi hub.`);
        setActiveTab('orders');
        void loadData();
      } else {
        Alert.alert('Order Failed', data.message || 'Could not place order right now.');
      }
    } catch {
      Alert.alert('Offline', 'Could not reach server. Please try again when online.');
    }
  };

  const quickRestock = async (snackId: string) => {
    try {
      const resp = await fetch(`${API_BASE_URL}/v1/inventory/${snackId}/restock`, {
        method: 'POST',
        headers: auth.authHeaders,
        body: JSON.stringify({ addKg: 10 }),
      });
      if (resp.ok) {
        Alert.alert('Stock Updated', 'Added +10 kg to available stock.');
        void loadData();
      }
    } catch {
      Alert.alert('Error', 'Could not update stock right now.');
    }
  };

  const totalCartPacks = Object.values(cart).reduce((sum, q) => sum + q, 0);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ReachabilityBar isOnline={isOnline} onlineText={t.statusOnline} offlineText={t.statusOffline} />
      {runtimeGate.decision.decision === 'prompt_soft_update' && !runtimeGate.softDismissed && (
        <SoftUpdateBanner
          decision={runtimeGate.decision}
          primaryColor={theme.colors.primary}
          onDismiss={runtimeGate.dismissSoftUpdate}
        />
      )}

      {!auth.isSignedIn ? (
        <KeyboardSafeScreen backgroundColor={theme.colors.background}>
          <SignInScreen
            t={t}
            primaryColor={theme.colors.primary}
            onPasswordSignIn={auth.signInWithPassword}
            onPasswordSignUp={auth.signUpWithPassword}
            onRequestPasswordReset={auth.requestPasswordReset}
            onCompletePasswordReset={auth.completePasswordReset}
            onGoogleSignIn={auth.signInWithGoogle}
          />
        </KeyboardSafeScreen>
      ) : auth.needsStoreOnboarding ? (
        <KeyboardSafeScreen backgroundColor={theme.colors.background}>
          <StoreOnboardingScreen
            t={t}
            primaryColor={theme.colors.primary}
            onComplete={async (values) => {
              const res = await auth.completeStoreOnboarding(values);
              if (!res.ok) {
                Alert.alert('Could Not Save', res.message || 'Please check your store details.');
              }
            }}
          />
        </KeyboardSafeScreen>
      ) : (
        <View style={{ flex: 1 }}>
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Jaydev Namkeens</Text>
              <Text style={styles.headerSub}>
                {auth.user?.fullName} • {auth.role === 'admin' ? 'Admin' : auth.store?.storeName || 'Store Partner'}
              </Text>
            </View>
            <Pressable onPress={() => void auth.signOut()} style={styles.signOutBtn}>
              <Text style={styles.signOutText}>Sign Out</Text>
            </Pressable>
          </View>

          <View style={styles.navTabs}>
            <Pressable
              onPress={() => setActiveTab('catalog')}
              style={[styles.navTab, activeTab === 'catalog' && { backgroundColor: theme.colors.primary }]}
            >
              <Text style={[styles.navTabText, activeTab === 'catalog' && styles.navTabTextActive]}>
                Snacks ({snacks.length})
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setActiveTab('orders')}
              style={[styles.navTab, activeTab === 'orders' && { backgroundColor: theme.colors.primary }]}
            >
              <Text style={[styles.navTabText, activeTab === 'orders' && styles.navTabTextActive]}>
                Orders ({orders.length})
              </Text>
            </Pressable>
          </View>

          {activeTab === 'catalog' ? (
            <View style={{ flex: 1 }}>
              <FlatList
                data={snacks}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ padding: 16, gap: 10 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadData()} />}
                ListEmptyComponent={
                  <Text style={styles.emptyText}>Pull down to load wholesale snacks catalog.</Text>
                }
                renderItem={({ item }) => {
                  const qty = cart[item.id] ?? 0;
                  return (
                    <View style={styles.card}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>{item.name}</Text>
                        <Text style={styles.cardMeta}>
                          {item.code} • {formatWeight(item.packWeightGrams)} • Stock: {item.availableStockKg} kg
                        </Text>
                        <Text style={styles.cardPrice}>{formatInr(item.unitPriceInr)} / pack</Text>
                      </View>
                      {auth.role === 'admin' ? (
                        <Pressable
                          onPress={() => void quickRestock(item.id)}
                          style={[styles.actionPill, { backgroundColor: theme.colors.primary }]}
                        >
                          <Text style={styles.actionPillText}>+10 kg</Text>
                        </Pressable>
                      ) : (
                        <View style={styles.qtyRow}>
                          <Pressable
                            onPress={() => setCart((p) => ({ ...p, [item.id]: Math.max(0, (p[item.id] ?? 0) - 1) }))}
                            style={styles.qtyBtn}
                          >
                            <Text style={styles.qtyBtnText}>-</Text>
                          </Pressable>
                          <Text style={styles.qtyCount}>{qty}</Text>
                          <Pressable
                            onPress={() => setCart((p) => ({ ...p, [item.id]: (p[item.id] ?? 0) + 1 }))}
                            style={[styles.qtyBtn, { backgroundColor: theme.colors.primary }]}
                          >
                            <Text style={[styles.qtyBtnText, { color: '#FFFFFF' }]}>+</Text>
                          </Pressable>
                        </View>
                      )}
                    </View>
                  );
                }}
              />
              {auth.role !== 'admin' && totalCartPacks > 0 && (
                <Pressable
                  onPress={() => void placeOrderFromCart()}
                  style={[styles.checkoutBar, { backgroundColor: theme.colors.primary }]}
                >
                  <Text style={styles.checkoutBarText}>Place Wholesale Order ({totalCartPacks} packs)</Text>
                </Pressable>
              )}
            </View>
          ) : (
            <PaginatedOrdersList orders={orders} refreshing={refreshing} onRefresh={() => void loadData()} />
          )}

          <AppDialog
            visible={biometric.shouldPromptAfterLogin}
            title="Enable Quick Unlock?"
            message={`Use ${biometric.capabilityLabel} next time you open Jaydev Namkeens. You can also change this later in Settings.`}
            confirmLabel="Enable Quick Unlock"
            cancelLabel="Not Now"
            primaryColor={theme.colors.primary}
            surfaceColor={theme.colors.surfaceLowest}
            textColor={theme.colors.onSurface}
            onConfirm={() => void biometric.enableFromPromptOrSettings()}
            onCancel={biometric.declinePostLoginPrompt}
          />
        </View>
      )}
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <MobileErrorBoundary>
        <MobileContent />
      </MobileErrorBoundary>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  centerScreen: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#FFF8F5' },
  loadingText: { marginTop: 12, fontSize: 14, color: '#554336', fontWeight: '600' },
  errorTitle: { fontSize: 22, fontWeight: '700', color: '#231A13', marginBottom: 8 },
  errorBody: { fontSize: 14, color: '#554336', textAlign: 'center', marginBottom: 8 },
  errorDetail: { fontSize: 12, color: '#BA1A1A', textAlign: 'center', marginBottom: 16 },
  retryBtn: { backgroundColor: '#C86A00', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  retryBtnText: { color: '#FFFFFF', fontWeight: '700' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#EADFD6', backgroundColor: '#FFFFFF' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#231A13' },
  headerSub: { fontSize: 12, color: '#554336', marginTop: 2 },
  signOutBtn: { borderWidth: 1, borderColor: '#DBC2B1', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  signOutText: { fontSize: 12, fontWeight: '600', color: '#231A13' },
  navTabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 12 },
  navTab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center', backgroundColor: '#F3E7DF' },
  navTabText: { fontSize: 13, fontWeight: '700', color: '#554336' },
  navTabTextActive: { color: '#FFFFFF' },
  emptyText: { textAlign: 'center', color: '#554336', marginTop: 40, fontSize: 14 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#EADFD6' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#231A13' },
  cardMeta: { fontSize: 12, color: '#554336', marginTop: 2 },
  cardPrice: { fontSize: 14, fontWeight: '800', color: '#8E4A00', marginTop: 4 },
  actionPill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  actionPillText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#F3E7DF', justifyContent: 'center', alignItems: 'center' },
  qtyBtnText: { fontSize: 16, fontWeight: '700', color: '#231A13' },
  qtyCount: { fontSize: 14, fontWeight: '700', minWidth: 20, textAlign: 'center', color: '#231A13' },
  checkoutBar: { margin: 16, borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  checkoutBarText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
