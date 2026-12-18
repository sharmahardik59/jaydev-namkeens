import React, { Component, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type {
  BillPaymentStatus,
  DeliverySlot,
  Order,
  OrderStatus,
  SnackCategory,
  SnackItem,
  WholesaleBill,
} from '@jaydev/domain';
import { DICTIONARIES, formatInr, formatIstTime, formatWeight, type SupportedLocale } from '@jaydev/i18n';
import { useMobileAuth } from './auth/useMobileAuth';
import { useBiometricLock } from './auth/useBiometricLock';
import { useAppRuntimeGate } from './hooks/useAppRuntimeGate';
import { useNetworkSync } from './hooks/useNetworkSync';
import { useThemeController } from './hooks/useThemeController';
import { prefsStorage } from './storage/mmkv';
import { initNotifications } from './services/notifications';
import { openStoreDeliveryDirections } from './services/mapsLauncher';
import { getSnackPhotoSource, STITCH_BRAND_EMBLEM } from './services/stitchAssets';
import { AppDialog } from './components/common/AppDialog';
import { AppGateBlocker, SoftUpdateBanner } from './components/common/AppGateBlocker';
import { KeyboardSafeScreen } from './components/common/KeyboardSafeScreen';
import { ReachabilityBar } from './components/common/ReachabilityBar';
import { SignInScreen } from './features/auth/SignInScreen';
import { StoreOnboardingScreen } from './features/auth/StoreOnboardingScreen';
import { MobileSettingsView } from './features/settings/MobileSettingsView';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL || 'https://jaydev-namkeens-api.jaydev-namkeens.workers.dev';

type AdminTab = 'dashboard' | 'stock' | 'orders' | 'bills' | 'settings';
type StoreTab = 'catalog' | 'orders' | 'bills' | 'settings';
type ActiveTab = AdminTab | StoreTab;

interface DashboardSummary {
  todaySalesInr: number;
  pendingOrdersCount: number;
  lowStockCount: number;
  activeStoresCount: number;
}

const CATEGORY_OPTIONS: Array<{ id: 'all' | SnackCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'sev', label: 'Sev' },
  { id: 'chawana_mix', label: 'Chawana' },
  { id: 'tumtum_kurkure', label: 'Tumtum' },
  { id: 'chakri_gathiya', label: 'Chakri' },
  { id: 'wafers', label: 'Wafers' },
];

const ORDER_STATUS_STEPS: OrderStatus[] = ['pending', 'packed', 'dispatched', 'delivered'];

const DELIVERY_SLOTS: Array<{ id: DeliverySlot; label: string }> = [
  { id: 'tomorrow_morning', label: 'Tomorrow Morning' },
  { id: 'afternoon_route', label: 'Afternoon Route' },
  { id: 'urgent', label: 'Urgent Dispatch' },
];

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
  const { mode, setMode, accentId, setAccentId, theme } = useThemeController();
  const auth = useMobileAuth();
  const { isOnline } = useNetworkSync();
  const biometric = useBiometricLock();
  const runtimeGate = useAppRuntimeGate();

  const [locale, setLocaleState] = useState<SupportedLocale>(() => prefsStorage.getLocale());
  const setLocale = useCallback((next: SupportedLocale) => {
    prefsStorage.setLocale(next);
    setLocaleState(next);
  }, []);
  const t = DICTIONARIES[locale] ?? DICTIONARIES.en;

  const isAdmin = auth.role === 'admin';
  const [activeTab, setActiveTab] = useState<ActiveTab>('catalog');
  const [snacks, setSnacks] = useState<SnackItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [bills, setBills] = useState<WholesaleBill[]>([]);
  const [summary, setSummary] = useState<DashboardSummary>({
    todaySalesInr: 0,
    pendingOrdersCount: 0,
    lowStockCount: 0,
    activeStoresCount: 0,
  });
  const [refreshing, setRefreshing] = useState(false);

  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | SnackCategory>('all');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [billStatusFilter, setBillStatusFilter] = useState<'all' | BillPaymentStatus>('all');

  // Store cart & checkout modal
  const [cart, setCart] = useState<Record<string, number>>({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [deliverySlot, setDeliverySlot] = useState<DeliverySlot>('tomorrow_morning');
  const [orderNotes, setOrderNotes] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Bill receipt modal & Sign-out dialog
  const [selectedBill, setSelectedBill] = useState<WholesaleBill | null>(null);
  const [signOutDialogOpen, setSignOutDialogOpen] = useState(false);

  useEffect(() => {
    if (auth.isSignedIn) {
      setActiveTab(auth.role === 'admin' ? 'dashboard' : 'catalog');
    }
  }, [auth.isSignedIn, auth.role]);

  const loadData = useCallback(async () => {
    if (!auth.token) return;
    setRefreshing(true);
    try {
      const requests: Promise<Response>[] = [
        fetch(`${API_BASE_URL}/v1/inventory`, { headers: auth.authHeaders }),
        fetch(`${API_BASE_URL}/v1/orders`, { headers: auth.authHeaders }),
        fetch(`${API_BASE_URL}/v1/bills`, { headers: auth.authHeaders }),
      ];
      if (auth.role === 'admin') {
        requests.push(fetch(`${API_BASE_URL}/v1/dashboard/summary`, { headers: auth.authHeaders }));
      }
      const [invResp, ordResp, billResp, sumResp] = await Promise.all(requests);
      if (invResp?.ok) {
        const invData = (await invResp.json()) as SnackItem[];
        setSnacks(Array.isArray(invData) ? invData : []);
      }
      if (ordResp?.ok) {
        const ordData = (await ordResp.json()) as Order[];
        setOrders(Array.isArray(ordData) ? ordData : []);
      }
      if (billResp?.ok) {
        const billData = (await billResp.json()) as WholesaleBill[];
        setBills(Array.isArray(billData) ? billData : []);
      }
      if (sumResp?.ok) {
        const sumData = (await sumResp.json()) as DashboardSummary;
        if (sumData && typeof sumData.todaySalesInr === 'number') {
          setSummary(sumData);
        }
      }
    } catch {
      // Retain last loaded data when offline
    } finally {
      setRefreshing(false);
    }
  }, [auth.token, auth.authHeaders, auth.role]);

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

  const filteredSnacks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return snacks.filter((s) => {
      const matchCat = selectedCategory === 'all' || s.category === selectedCategory;
      const matchQuery = !q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [snacks, searchQuery, selectedCategory]);

  const lowStockSnacks = useMemo(
    () => snacks.filter((s) => s.availableStockKg <= s.lowStockThresholdKg),
    [snacks]
  );

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'all') return orders;
    return orders.filter((o) => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  const filteredBills = useMemo(() => {
    if (billStatusFilter === 'all') return bills;
    return bills.filter((b) => b.paymentStatus === billStatusFilter);
  }, [bills, billStatusFilter]);

  const cartLines = useMemo(
    () =>
      snacks
        .filter((s) => (cart[s.id] ?? 0) > 0)
        .map((s) => {
          const quantityPacks = cart[s.id] ?? 0;
          return {
            snackId: s.id,
            snackName: s.name,
            packWeightGrams: s.packWeightGrams,
            quantityPacks,
            unitPriceInr: s.unitPriceInr,
            lineTotalInr: quantityPacks * s.unitPriceInr,
          };
        }),
    [snacks, cart]
  );

  const totalCartPacks = useMemo(
    () => cartLines.reduce((sum, item) => sum + item.quantityPacks, 0),
    [cartLines]
  );
  const totalCartAmount = useMemo(
    () => cartLines.reduce((sum, item) => sum + item.lineTotalInr, 0),
    [cartLines]
  );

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
        <Text style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
          Opening Jaydev Namkeens...
        </Text>
      </SafeAreaView>
    );
  }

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
      } else {
        Alert.alert('Update Failed', 'Could not restock right now.');
      }
    } catch {
      Alert.alert('Offline', 'Could not reach server. Please try again when online.');
    }
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      const resp = await fetch(`${API_BASE_URL}/v1/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: auth.authHeaders,
        body: JSON.stringify({ status }),
      });
      if (resp.ok) {
        Alert.alert('Order Updated', `Order marked as ${status}.`);
        void loadData();
      } else {
        Alert.alert('Update Failed', 'Could not update order status.');
      }
    } catch {
      Alert.alert('Offline', 'Could not reach server. Please try again when online.');
    }
  };

  const generateBillForOrder = async (orderId: string) => {
    try {
      const resp = await fetch(`${API_BASE_URL}/v1/bills`, {
        method: 'POST',
        headers: auth.authHeaders,
        body: JSON.stringify({ orderId }),
      });
      const data = (await resp.json()) as { billNumber?: string; message?: string };
      if (resp.ok) {
        Alert.alert('Wholesale Bill Ready', `Generated bill ${data.billNumber || ''}.`);
        void loadData();
      } else {
        Alert.alert('Bill Notice', data.message || 'Could not generate bill right now.');
      }
    } catch {
      Alert.alert('Offline', 'Could not reach server. Please try again when online.');
    }
  };

  const updateBillStatus = async (billId: string, paymentStatus: BillPaymentStatus) => {
    try {
      const resp = await fetch(`${API_BASE_URL}/v1/bills/${billId}/status`, {
        method: 'PATCH',
        headers: auth.authHeaders,
        body: JSON.stringify({ paymentStatus }),
      });
      if (resp.ok) {
        Alert.alert('Bill Updated', `Bill marked as ${paymentStatus}.`);
        void loadData();
      } else {
        Alert.alert('Update Failed', 'Could not update bill status.');
      }
    } catch {
      Alert.alert('Offline', 'Could not reach server. Please try again when online.');
    }
  };

  const placeOrderFromCart = async () => {
    if (cartLines.length === 0) {
      Alert.alert('Select Snacks', 'Add at least one snack pack before placing an order.');
      return;
    }
    setSubmittingOrder(true);
    try {
      const resp = await fetch(`${API_BASE_URL}/v1/orders`, {
        method: 'POST',
        headers: auth.authHeaders,
        body: JSON.stringify({
          items: cartLines.map(({ snackId, snackName, packWeightGrams, quantityPacks, unitPriceInr }) => ({
            snackId,
            snackName,
            packWeightGrams,
            quantityPacks,
            unitPriceInr,
          })),
          deliverySlot,
          notes: orderNotes.trim() || undefined,
        }),
      });
      const data = (await resp.json()) as { orderNumber?: string; message?: string };
      if (resp.ok) {
        setCart({});
        setOrderNotes('');
        setCheckoutOpen(false);
        Alert.alert(
          'Order Placed',
          `Order ${data.orderNumber || ''} has been submitted to Sihunj Chowkdi hub.`
        );
        setActiveTab('orders');
        void loadData();
      } else {
        Alert.alert('Order Failed', data.message || 'Could not place order right now.');
      }
    } catch {
      Alert.alert('Offline', 'Could not reach server. Please try again when online.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const c = theme.colors;

  const badgeColorsForStatus = (status: string) => {
    if (status === 'delivered' || status === 'paid') {
      return { bg: c.successContainer, fg: c.success };
    }
    if (status === 'dispatched' || status === 'packed') {
      return { bg: c.surfaceHigh, fg: c.tertiary };
    }
    if (status === 'overdue' || status === 'cancelled') {
      return { bg: c.errorContainer, fg: c.error };
    }
    return { bg: c.warningContainer, fg: c.warning };
  };

  const navItems: Array<{ id: ActiveTab; label: string; short: string }> = isAdmin
    ? [
        { id: 'dashboard', label: t.navDashboard, short: 'Home' },
        { id: 'stock', label: t.navInventory, short: 'Stock' },
        { id: 'orders', label: t.navOrders, short: 'Orders' },
        { id: 'bills', label: t.navBills, short: 'Bills' },
        { id: 'settings', label: t.navSettings, short: 'More' },
      ]
    : [
        { id: 'catalog', label: t.navCatalog, short: 'Catalog' },
        { id: 'orders', label: t.navMyOrders, short: 'Orders' },
        { id: 'bills', label: t.navMyBills, short: 'Bills' },
        { id: 'settings', label: t.navSettings, short: 'More' },
      ];

  const renderAdminDashboard = () => (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 28 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadData()} />}
    >
      {/* 2x2 Stitch KPI Grid */}
      <View style={styles.kpiGrid}>
        <View style={[styles.kpiCard, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant }]}>
          <Text style={[styles.kpiLabel, { color: c.onSurfaceVariant }]}>TODAY&apos;S SALES</Text>
          <Text style={[styles.kpiValue, { color: c.primary }]}>{formatInr(summary.todaySalesInr)}</Text>
        </View>
        <View style={[styles.kpiCard, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant }]}>
          <Text style={[styles.kpiLabel, { color: c.onSurfaceVariant }]}>PENDING ORDERS</Text>
          <Text style={[styles.kpiValue, { color: c.onSurface }]}>{summary.pendingOrdersCount}</Text>
        </View>
        <View style={[styles.kpiCard, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant }]}>
          <Text style={[styles.kpiLabel, { color: c.onSurfaceVariant }]}>LOW STOCK</Text>
          <Text style={[styles.kpiValue, { color: c.error }]}>
            {summary.lowStockCount || lowStockSnacks.length}
          </Text>
        </View>
        <View style={[styles.kpiCard, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant }]}>
          <Text style={[styles.kpiLabel, { color: c.onSurfaceVariant }]}>ACTIVE STORES</Text>
          <Text style={[styles.kpiValue, { color: c.success }]}>{summary.activeStoresCount}</Text>
        </View>
      </View>

      {/* Low Stock Alerts */}
      <View style={[styles.sectionCard, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: c.onSurface }]}>Low Stock Alerts</Text>
          <Pressable onPress={() => setActiveTab('stock')}>
            <Text style={[styles.linkText, { color: c.primary }]}>View All</Text>
          </Pressable>
        </View>
        {lowStockSnacks.length === 0 ? (
          <Text style={[styles.mutedText, { color: c.onSurfaceVariant }]}>
            All snack varieties are well stocked.
          </Text>
        ) : (
          lowStockSnacks.slice(0, 4).map((item) => (
            <View
              key={item.id}
              style={[styles.inlineRow, { borderTopColor: c.outlineVariant }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: c.onSurface }]}>{item.name}</Text>
                <Text style={[styles.cardMeta, { color: c.error }]}>
                  {item.availableStockKg} kg left (min {item.lowStockThresholdKg} kg)
                </Text>
              </View>
              <Pressable
                onPress={() => void quickRestock(item.id)}
                style={[styles.actionPill, { backgroundColor: c.primary }]}
              >
                <Text style={[styles.actionPillText, { color: c.onPrimary }]}>+10 kg</Text>
              </Pressable>
            </View>
          ))
        )}
      </View>

      {/* Recent Store Orders */}
      <View style={[styles.sectionCard, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: c.onSurface }]}>Recent Store Orders</Text>
          <Pressable onPress={() => setActiveTab('orders')}>
            <Text style={[styles.linkText, { color: c.primary }]}>Manage</Text>
          </Pressable>
        </View>
        {orders.slice(0, 4).map((ord) => {
          const badge = badgeColorsForStatus(ord.status);
          return (
            <View key={ord.id} style={[styles.inlineRow, { borderTopColor: c.outlineVariant }]}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={[styles.cardTitle, { color: c.onSurface }]}>
                  {ord.orderNumber} • {ord.storeName}
                </Text>
                <Text style={[styles.cardMeta, { color: c.onSurfaceVariant }]}>
                  {ord.totalPacks} packs • {formatInr(ord.subtotalInr)}
                </Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                <Text style={[styles.statusBadgeText, { color: badge.fg }]}>
                  {ord.status.toUpperCase()}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );

  const renderSnacksList = () => (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View style={styles.filterHeader}>
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search snacks by name or code..."
          placeholderTextColor={c.onSurfaceVariant}
          style={[
            styles.searchInput,
            {
              backgroundColor: c.surfaceLowest,
              borderColor: c.outlineVariant,
              color: c.onSurface,
            },
          ]}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillRow}
        >
          {CATEGORY_OPTIONS.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCategory(cat.id)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? c.primary : c.surfaceLowest,
                    borderColor: active ? c.primary : c.outlineVariant,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    { color: active ? c.onPrimary : c.onSurfaceVariant },
                  ]}
                >
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={filteredSnacks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 10, paddingBottom: 96 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadData()} />}
        ListEmptyComponent={
          <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>
            No matching wholesale snacks found.
          </Text>
        }
        renderItem={({ item }) => {
          const qty = cart[item.id] ?? 0;
          const isLow = item.availableStockKg <= item.lowStockThresholdKg;
          return (
            <View
              style={[
                styles.card,
                { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant },
              ]}
            >
              <Image source={getSnackPhotoSource(item.category)} style={styles.snackThumb} />
              <View style={{ flex: 1, paddingRight: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <Text style={[styles.cardTitle, { color: c.onSurface }]}>{item.name}</Text>
                  {isLow && (
                    <View style={[styles.statusBadge, { backgroundColor: c.errorContainer }]}>
                      <Text style={[styles.statusBadgeText, { color: c.error }]}>LOW</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.cardMeta, { color: c.onSurfaceVariant }]}>
                  {item.code} • {formatWeight(item.packWeightGrams)} • {item.availableStockKg} kg avail
                </Text>
                <Text style={[styles.cardPrice, { color: c.primary }]}>
                  {formatInr(item.unitPriceInr)} / pack
                </Text>
              </View>
              {isAdmin ? (
                <Pressable
                  onPress={() => void quickRestock(item.id)}
                  style={[styles.actionPill, { backgroundColor: c.primary }]}
                >
                  <Text style={[styles.actionPillText, { color: c.onPrimary }]}>+10 kg</Text>
                </Pressable>
              ) : (
                <View style={styles.qtyRow}>
                  <Pressable
                    onPress={() =>
                      setCart((p) => ({ ...p, [item.id]: Math.max(0, (p[item.id] ?? 0) - 1) }))
                    }
                    style={[styles.qtyBtn, { backgroundColor: c.surfaceHigh }]}
                  >
                    <Text style={[styles.qtyBtnText, { color: c.onSurface }]}>-</Text>
                  </Pressable>
                  <Text style={[styles.qtyCount, { color: c.onSurface }]}>{qty}</Text>
                  <Pressable
                    onPress={() => setCart((p) => ({ ...p, [item.id]: (p[item.id] ?? 0) + 1 }))}
                    style={[styles.qtyBtn, { backgroundColor: c.primary }]}
                  >
                    <Text style={[styles.qtyBtnText, { color: c.onPrimary }]}>+</Text>
                  </Pressable>
                </View>
              )}
            </View>
          );
        }}
      />

      {!isAdmin && totalCartPacks > 0 && (
        <View style={styles.floatingCartWrap}>
          <Pressable
            onPress={() => setCheckoutOpen(true)}
            style={[styles.checkoutBar, { backgroundColor: c.primary }]}
          >
            <View>
              <Text style={[styles.checkoutBarMeta, { color: c.onPrimary }]}>
                {totalCartPacks} packs selected
              </Text>
              <Text style={[styles.checkoutBarText, { color: c.onPrimary }]}>
                {formatInr(totalCartAmount)}
              </Text>
            </View>
            <Text style={[styles.checkoutCta, { color: c.onPrimary }]}>Review Order →</Text>
          </Pressable>
        </View>
      )}
    </View>
  );

  const renderOrdersTab = () => (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ maxHeight: 52 }}
        contentContainerStyle={[styles.pillRow, { paddingHorizontal: 16, paddingVertical: 10 }]}
      >
        {(['all', 'pending', 'packed', 'dispatched', 'delivered'] as const).map((status) => {
          const active = orderStatusFilter === status;
          return (
            <Pressable
              key={status}
              onPress={() => setOrderStatusFilter(status)}
              style={[
                styles.filterPill,
                {
                  backgroundColor: active ? c.primary : c.surfaceLowest,
                  borderColor: active ? c.primary : c.outlineVariant,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterPillText,
                  { color: active ? c.onPrimary : c.onSurfaceVariant },
                ]}
              >
                {status === 'all' ? 'All Orders' : status.charAt(0).toUpperCase() + status.slice(1)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <FlatList
        data={filteredOrders}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 12, paddingBottom: 28 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadData()} />}
        ListEmptyComponent={
          <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>
            No store orders match this filter.
          </Text>
        }
        renderItem={({ item }) => {
          const badge = badgeColorsForStatus(item.status);
          const stepIndex = ORDER_STATUS_STEPS.indexOf(item.status);
          return (
            <View
              style={[
                styles.orderCard,
                { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.cardTitle, { color: c.onSurface }]}>{item.orderNumber}</Text>
                <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                  <Text style={[styles.statusBadgeText, { color: badge.fg }]}>
                    {item.status.toUpperCase()}
                  </Text>
                </View>
              </View>
              <Text style={[styles.cardMeta, { color: c.onSurface, fontWeight: '600', marginTop: 4 }]}>
                {item.storeName}
              </Text>
              <Text style={[styles.cardMeta, { color: c.onSurfaceVariant }]}>
                {item.storeAddress}
              </Text>
              <Text style={[styles.cardMeta, { color: c.onSurfaceVariant, marginTop: 4 }]}>
                {item.totalPacks} packs • {item.totalWeightKg} kg • {formatIstTime(item.createdAt)}
              </Text>
              <Text style={[styles.cardPrice, { color: c.primary }]}>
                {formatInr(item.subtotalInr)}
              </Text>

              {/* 4-Step Live Progress Bar */}
              <View style={styles.progressRow}>
                {ORDER_STATUS_STEPS.map((step, idx) => {
                  const done = stepIndex >= idx;
                  return (
                    <View key={step} style={styles.progressStep}>
                      <View
                        style={[
                          styles.progressBarSeg,
                          { backgroundColor: done ? c.primary : c.surfaceHigh },
                        ]}
                      />
                      <Text
                        style={[
                          styles.progressLabel,
                          { color: done ? c.primary : c.onSurfaceVariant },
                        ]}
                      >
                        {step.charAt(0).toUpperCase() + step.slice(1)}
                      </Text>
                    </View>
                  );
                })}
              </View>

              {isAdmin && (
                <View style={styles.orderActionRow}>
                  <Pressable
                    onPress={() => void openStoreDeliveryDirections(item.storeAddress)}
                    style={[styles.secondaryBtn, { borderColor: c.outlineVariant }]}
                  >
                    <Text style={[styles.secondaryBtnText, { color: c.onSurface }]}>Route</Text>
                  </Pressable>
                  {item.status === 'pending' && (
                    <Pressable
                      onPress={() => void updateOrderStatus(item.id, 'packed')}
                      style={[styles.secondaryBtn, { borderColor: c.primary }]}
                    >
                      <Text style={[styles.secondaryBtnText, { color: c.primary }]}>Pack</Text>
                    </Pressable>
                  )}
                  {(item.status === 'pending' || item.status === 'packed') && (
                    <Pressable
                      onPress={() => void updateOrderStatus(item.id, 'dispatched')}
                      style={[styles.actionPill, { backgroundColor: c.primary }]}
                    >
                      <Text style={[styles.actionPillText, { color: c.onPrimary }]}>Dispatch</Text>
                    </Pressable>
                  )}
                  {item.status === 'dispatched' && (
                    <Pressable
                      onPress={() => void updateOrderStatus(item.id, 'delivered')}
                      style={[styles.actionPill, { backgroundColor: c.success }]}
                    >
                      <Text style={[styles.actionPillText, { color: '#FFFFFF' }]}>Delivered</Text>
                    </Pressable>
                  )}
                  <Pressable
                    onPress={() => void generateBillForOrder(item.id)}
                    style={[styles.secondaryBtn, { borderColor: c.primary }]}
                  >
                    <Text style={[styles.secondaryBtnText, { color: c.primary }]}>Bill</Text>
                  </Pressable>
                </View>
              )}
            </View>
          );
        }}
      />
    </View>
  );

  const renderBillsTab = () => {
    const totalBilled = bills.reduce((sum, b) => sum + b.grandTotalInr, 0);
    const totalPaid = bills
      .filter((b) => b.paymentStatus === 'paid')
      .reduce((sum, b) => sum + b.grandTotalInr, 0);
    const totalOutstanding = totalBilled - totalPaid;

    return (
      <View style={{ flex: 1, backgroundColor: c.background }}>
        <View style={styles.billSummaryRow}>
          <View style={[styles.billSummaryCard, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant }]}>
            <Text style={[styles.kpiLabel, { color: c.onSurfaceVariant }]}>TOTAL BILLED</Text>
            <Text style={[styles.billSummaryVal, { color: c.onSurface }]}>{formatInr(totalBilled)}</Text>
          </View>
          <View style={[styles.billSummaryCard, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant }]}>
            <Text style={[styles.kpiLabel, { color: c.onSurfaceVariant }]}>OUTSTANDING</Text>
            <Text style={[styles.billSummaryVal, { color: c.error }]}>{formatInr(totalOutstanding)}</Text>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ maxHeight: 48 }}
          contentContainerStyle={[styles.pillRow, { paddingHorizontal: 16, paddingVertical: 6 }]}
        >
          {(['all', 'paid', 'unpaid', 'overdue'] as const).map((st) => {
            const active = billStatusFilter === st;
            return (
              <Pressable
                key={st}
                onPress={() => setBillStatusFilter(st)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? c.primary : c.surfaceLowest,
                    borderColor: active ? c.primary : c.outlineVariant,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    { color: active ? c.onPrimary : c.onSurfaceVariant },
                  ]}
                >
                  {st === 'all' ? 'All Bills' : st.charAt(0).toUpperCase() + st.slice(1)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <FlatList
          data={filteredBills}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 10, paddingBottom: 28 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadData()} />}
          ListEmptyComponent={
            <Text style={[styles.emptyText, { color: c.onSurfaceVariant }]}>
              No wholesale bills available yet.
            </Text>
          }
          renderItem={({ item }) => {
            const badge = badgeColorsForStatus(item.paymentStatus);
            return (
              <Pressable
                onPress={() => setSelectedBill(item)}
                style={[
                  styles.orderCard,
                  { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.cardTitle, { color: c.onSurface }]}>{item.billNumber}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                    <Text style={[styles.statusBadgeText, { color: badge.fg }]}>
                      {item.paymentStatus.toUpperCase()}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.cardMeta, { color: c.onSurface, fontWeight: '600', marginTop: 4 }]}>
                  {item.storeName}
                </Text>
                <Text style={[styles.cardMeta, { color: c.onSurfaceVariant }]}>
                  Order {item.orderNumber} • {formatIstTime(item.issuedAt)}
                </Text>
                <View style={[styles.rowBetween, { marginTop: 8 }]}>
                  <Text style={[styles.cardPrice, { color: c.primary, marginTop: 0 }]}>
                    {formatInr(item.grandTotalInr)}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    {isAdmin && (
                      <Pressable
                        onPress={() =>
                          void updateBillStatus(
                            item.id,
                            item.paymentStatus === 'paid' ? 'unpaid' : 'paid'
                          )
                        }
                        style={[
                          styles.actionPill,
                          {
                            backgroundColor:
                              item.paymentStatus === 'paid' ? c.warning : c.success,
                          },
                        ]}
                      >
                        <Text style={[styles.actionPillText, { color: '#FFFFFF' }]}>
                          {item.paymentStatus === 'paid' ? 'Unpaid' : 'Mark Paid'}
                        </Text>
                      </Pressable>
                    )}
                    <Text style={[styles.linkText, { color: c.primary }]}>Receipt →</Text>
                  </View>
                </View>
              </Pressable>
            );
          }}
        />
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }}>
      <ReachabilityBar isOnline={isOnline} onlineText={t.statusOnline} offlineText={t.statusOffline} />
      {runtimeGate.decision.decision === 'prompt_soft_update' && !runtimeGate.softDismissed && (
        <SoftUpdateBanner
          decision={runtimeGate.decision}
          primaryColor={c.primary}
          onDismiss={runtimeGate.dismissSoftUpdate}
        />
      )}

      {!auth.isSignedIn ? (
        <KeyboardSafeScreen backgroundColor={c.background}>
          <SignInScreen
            t={t}
            primaryColor={c.primary}
            onPasswordSignIn={auth.signInWithPassword}
            onPasswordSignUp={auth.signUpWithPassword}
            onRequestPasswordReset={auth.requestPasswordReset}
            onCompletePasswordReset={auth.completePasswordReset}
            onGoogleSignIn={auth.signInWithGoogle}
          />
        </KeyboardSafeScreen>
      ) : auth.needsStoreOnboarding ? (
        <KeyboardSafeScreen backgroundColor={c.background}>
          <StoreOnboardingScreen
            t={t}
            primaryColor={c.primary}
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
          {/* Stitch Top Brand Header */}
          <View
            style={[
              styles.header,
              { backgroundColor: c.surfaceLowest, borderBottomColor: c.outlineVariant },
            ]}
          >
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Image source={STITCH_BRAND_EMBLEM} style={styles.brandEmblem} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.headerTitle, { color: c.onSurface }]}>{t.brandName}</Text>
              <Text style={[styles.headerSub, { color: c.onSurfaceVariant }]} numberOfLines={1}>
                {auth.user?.fullName} • {isAdmin ? 'Admin Hub' : auth.store?.storeName || 'Store Partner'}
              </Text>
              </View>
            </View>
            <Pressable
              onPress={() => setActiveTab('settings')}
              style={[styles.rolePill, { backgroundColor: c.surfaceLow, borderColor: c.outlineVariant }]}
            >
              <Text style={[styles.rolePillText, { color: c.primary }]}>
                {mode === 'light' ? 'Light' : 'Dark'} • {locale.toUpperCase()}
              </Text>
            </Pressable>
          </View>

          {/* Active Screen Body */}
          <View style={{ flex: 1 }}>
            {activeTab === 'dashboard' && isAdmin && renderAdminDashboard()}
            {(activeTab === 'stock' || activeTab === 'catalog') && renderSnacksList()}
            {activeTab === 'orders' && renderOrdersTab()}
            {activeTab === 'bills' && renderBillsTab()}
            {activeTab === 'settings' && (
              <MobileSettingsView
                t={t}
                mode={mode}
                accentId={accentId}
                locale={locale}
                colors={c}
                userName={auth.user?.fullName || 'Jaydev User'}
                userRoleLabel={isAdmin ? 'Wholesale Admin' : auth.store?.storeName || 'Store Partner'}
                userContact={auth.user?.phone || auth.user?.email || ''}
                biometricLabel={biometric.capabilityLabel}
                biometricEnabled={biometric.enabled}
                onSetMode={setMode}
                onSetAccent={setAccentId}
                onSetLocale={setLocale}
                onToggleBiometric={() => void biometric.enableFromPromptOrSettings()}
                onRequestSignOut={() => setSignOutDialogOpen(true)}
              />
            )}
          </View>

          {/* Stitch Fixed Bottom Navigation Bar */}
          <View
            style={[
              styles.bottomNav,
              { backgroundColor: c.surfaceLowest, borderTopColor: c.outlineVariant },
            ]}
          >
            {navItems.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setActiveTab(tab.id)}
                  style={styles.bottomNavItem}
                >
                  <View
                    style={[
                      styles.bottomNavIndicator,
                      { backgroundColor: active ? c.primary : 'transparent' },
                    ]}
                  />
                  <Text
                    style={[
                      styles.bottomNavText,
                      { color: active ? c.primary : c.onSurfaceVariant },
                      active && { fontWeight: '800' },
                    ]}
                    numberOfLines={1}
                  >
                    {tab.short}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Store Checkout Review Modal */}
          <Modal visible={checkoutOpen} transparent animationType="slide" onRequestClose={() => setCheckoutOpen(false)}>
            <View style={styles.modalBackdrop}>
              <View style={[styles.modalSheet, { backgroundColor: c.surfaceLowest }]}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.modalTitle, { color: c.onSurface }]}>Review Wholesale Order</Text>
                  <Pressable onPress={() => setCheckoutOpen(false)}>
                    <Text style={[styles.linkText, { color: c.onSurfaceVariant }]}>Close</Text>
                  </Pressable>
                </View>

                <ScrollView style={{ maxHeight: 260, marginVertical: 12 }}>
                  {cartLines.map((line) => (
                    <View
                      key={line.snackId}
                      style={[styles.inlineRow, { borderTopColor: c.outlineVariant }]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.cardTitle, { color: c.onSurface }]}>{line.snackName}</Text>
                        <Text style={[styles.cardMeta, { color: c.onSurfaceVariant }]}>
                          {line.quantityPacks} × {formatInr(line.unitPriceInr)} ({formatWeight(line.packWeightGrams)})
                        </Text>
                      </View>
                      <Text style={[styles.cardPrice, { color: c.primary, marginTop: 0 }]}>
                        {formatInr(line.lineTotalInr)}
                      </Text>
                    </View>
                  ))}
                </ScrollView>

                <Text style={[styles.subLabel, { color: c.onSurfaceVariant }]}>Delivery Slot</Text>
                <View style={styles.slotRow}>
                  {DELIVERY_SLOTS.map((slot) => {
                    const active = deliverySlot === slot.id;
                    return (
                      <Pressable
                        key={slot.id}
                        onPress={() => setDeliverySlot(slot.id)}
                        style={[
                          styles.slotChip,
                          {
                            backgroundColor: active ? c.primary : c.surfaceLow,
                            borderColor: active ? c.primary : c.outlineVariant,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.slotChipText,
                            { color: active ? c.onPrimary : c.onSurface },
                          ]}
                        >
                          {slot.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <TextInput
                  value={orderNotes}
                  onChangeText={setOrderNotes}
                  placeholder="Optional delivery note (e.g. call before arrival)"
                  placeholderTextColor={c.onSurfaceVariant}
                  style={[
                    styles.searchInput,
                    {
                      backgroundColor: c.surfaceLow,
                      borderColor: c.outlineVariant,
                      color: c.onSurface,
                      marginTop: 10,
                    },
                  ]}
                />

                <View style={[styles.rowBetween, { marginTop: 14, marginBottom: 12 }]}>
                  <Text style={[styles.cardTitle, { color: c.onSurface }]}>Order Total</Text>
                  <Text style={[styles.kpiValue, { color: c.primary }]}>{formatInr(totalCartAmount)}</Text>
                </View>

                <Pressable
                  disabled={submittingOrder}
                  onPress={() => void placeOrderFromCart()}
                  style={[styles.primaryFullBtn, { backgroundColor: c.primary }]}
                >
                  <Text style={[styles.primaryFullBtnText, { color: c.onPrimary }]}>
                    {submittingOrder ? 'Submitting...' : `Confirm Order (${totalCartPacks} packs)`}
                  </Text>
                </Pressable>
              </View>
            </View>
          </Modal>

          {/* Wholesale Bill Receipt Modal */}
          <Modal
            visible={Boolean(selectedBill)}
            transparent
            animationType="fade"
            onRequestClose={() => setSelectedBill(null)}
          >
            <View style={styles.modalBackdrop}>
              {selectedBill && (
                <View style={[styles.modalSheet, { backgroundColor: c.surfaceLowest }]}>
                  <View style={styles.rowBetween}>
                    <View>
                      <Text style={[styles.sectionKicker, { color: c.primary }]}>
                        JAYDEV NAMKEENS • SIHUNJ CHOWKDI
                      </Text>
                      <Text style={[styles.modalTitle, { color: c.onSurface }]}>
                        {selectedBill.billNumber}
                      </Text>
                    </View>
                    <Pressable onPress={() => setSelectedBill(null)}>
                      <Text style={[styles.linkText, { color: c.onSurfaceVariant }]}>Close</Text>
                    </Pressable>
                  </View>

                  <Text style={[styles.cardMeta, { color: c.onSurface, marginTop: 8, fontWeight: '700' }]}>
                    {selectedBill.storeName}
                  </Text>
                  <Text style={[styles.cardMeta, { color: c.onSurfaceVariant }]}>
                    {selectedBill.storeAddress} • {selectedBill.storePhone}
                  </Text>
                  <Text style={[styles.cardMeta, { color: c.onSurfaceVariant, marginTop: 2 }]}>
                    Order {selectedBill.orderNumber} • Issued {formatIstTime(selectedBill.issuedAt)}
                  </Text>

                  <View style={[styles.receiptDivider, { borderTopColor: c.outlineVariant }]} />
                  <View style={styles.rowBetween}>
                    <Text style={[styles.cardMeta, { color: c.onSurfaceVariant }]}>Tax Mode</Text>
                    <Text style={[styles.cardMeta, { color: c.onSurface, fontWeight: '600' }]}>
                      {selectedBill.taxEnabled ? 'GST Enabled' : 'Simple Wholesale Bill (Non-GST)'}
                    </Text>
                  </View>
                  <View style={[styles.rowBetween, { marginTop: 8 }]}>
                    <Text style={[styles.cardTitle, { color: c.onSurface }]}>Grand Total</Text>
                    <Text style={[styles.kpiValue, { color: c.primary }]}>
                      {formatInr(selectedBill.grandTotalInr)}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setSelectedBill(null)}
                    style={[styles.primaryFullBtn, { backgroundColor: c.primary, marginTop: 16 }]}
                  >
                    <Text style={[styles.primaryFullBtnText, { color: c.onPrimary }]}>Done</Text>
                  </Pressable>
                </View>
              )}
            </View>
          </Modal>

          {/* Biometric Quick Unlock Prompt */}
          <AppDialog
            visible={biometric.shouldPromptAfterLogin}
            title="Enable Quick Unlock?"
            message={`Use ${biometric.capabilityLabel} next time you open Jaydev Namkeens. You can also change this later in Settings.`}
            confirmLabel="Enable Quick Unlock"
            cancelLabel="Not Now"
            primaryColor={c.primary}
            surfaceColor={c.surfaceLowest}
            textColor={c.onSurface}
            onConfirm={() => void biometric.enableFromPromptOrSettings()}
            onCancel={biometric.declinePostLoginPrompt}
          />

          {/* Sign Out Confirmation Dialog */}
          <AppDialog
            visible={signOutDialogOpen}
            title={t.signOutTitle}
            message={t.signOutMessage}
            confirmLabel={t.signOutConfirm}
            cancelLabel={t.cancel}
            primaryColor={c.error}
            surfaceColor={c.surfaceLowest}
            textColor={c.onSurface}
            onConfirm={() => {
              setSignOutDialogOpen(false);
              void auth.signOut();
            }}
            onCancel={() => setSignOutDialogOpen(false)}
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
  loadingText: { marginTop: 12, fontSize: 14, fontWeight: '600' },
  errorTitle: { fontSize: 22, fontWeight: '700', color: '#231A13', marginBottom: 8 },
  errorBody: { fontSize: 14, color: '#554336', textAlign: 'center', marginBottom: 8 },
  errorDetail: { fontSize: 12, color: '#BA1A1A', textAlign: 'center', marginBottom: 16 },
  retryBtn: { backgroundColor: '#C86A00', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  retryBtnText: { color: '#FFFFFF', fontWeight: '700' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  brandEmblem: { width: 38, height: 38, borderRadius: 10 },
  snackThumb: { width: 58, height: 58, borderRadius: 12, marginRight: 12 },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  headerSub: { fontSize: 12, marginTop: 2 },
  rolePill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  rolePillText: { fontSize: 11, fontWeight: '800' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48%', borderRadius: 14, padding: 14, borderWidth: 1 },
  kpiLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  kpiValue: { fontSize: 20, fontWeight: '800', marginTop: 6 },
  sectionCard: { borderRadius: 14, padding: 14, borderWidth: 1 },
  sectionTitle: { fontSize: 15, fontWeight: '800', marginBottom: 8 },
  sectionKicker: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, marginBottom: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    marginTop: 10,
    borderTopWidth: 1,
  },
  linkText: { fontSize: 13, fontWeight: '700' },
  mutedText: { fontSize: 13, marginTop: 4 },
  filterHeader: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  searchInput: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  pillRow: { flexDirection: 'row', gap: 8, paddingBottom: 4 },
  filterPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  filterPillText: { fontSize: 12, fontWeight: '700' },
  emptyText: { textAlign: 'center', marginTop: 40, fontSize: 14 },
  card: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 14, borderWidth: 1 },
  orderCard: { borderRadius: 14, padding: 14, borderWidth: 1 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  cardMeta: { fontSize: 12, marginTop: 2 },
  cardPrice: { fontSize: 14, fontWeight: '800', marginTop: 4 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  statusBadgeText: { fontSize: 10, fontWeight: '800' },
  actionPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  actionPillText: { fontWeight: '700', fontSize: 12 },
  secondaryBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  secondaryBtnText: { fontWeight: '700', fontSize: 12 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: { width: 32, height: 32, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  qtyBtnText: { fontSize: 16, fontWeight: '700' },
  qtyCount: { fontSize: 14, fontWeight: '700', minWidth: 20, textAlign: 'center' },
  floatingCartWrap: { position: 'absolute', left: 16, right: 16, bottom: 12 },
  checkoutBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  checkoutBarMeta: { fontSize: 11, fontWeight: '600', opacity: 0.9 },
  checkoutBarText: { fontSize: 16, fontWeight: '800' },
  checkoutCta: { fontSize: 14, fontWeight: '800' },
  progressRow: { flexDirection: 'row', gap: 6, marginTop: 12 },
  progressStep: { flex: 1 },
  progressBarSeg: { height: 4, borderRadius: 2, marginBottom: 4 },
  progressLabel: { fontSize: 10, fontWeight: '700', textAlign: 'center' },
  orderActionRow: { flexDirection: 'row', gap: 8, marginTop: 12, justifyContent: 'flex-end' },
  billSummaryRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12 },
  billSummaryCard: { flex: 1, borderRadius: 12, padding: 12, borderWidth: 1 },
  billSummaryVal: { fontSize: 17, fontWeight: '800', marginTop: 4 },
  bottomNav: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingBottom: 6,
    paddingTop: 2,
  },
  bottomNavItem: { flex: 1, alignItems: 'center', paddingVertical: 6 },
  bottomNavIndicator: { width: 24, height: 3, borderRadius: 2, marginBottom: 4 },
  bottomNavText: { fontSize: 11, fontWeight: '600' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(22, 18, 16, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 28,
  },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  subLabel: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  slotRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  slotChipText: { fontSize: 12, fontWeight: '700' },
  primaryFullBtn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  primaryFullBtnText: { fontSize: 15, fontWeight: '800' },
  receiptDivider: { borderTopWidth: 1, marginVertical: 14 },
});
