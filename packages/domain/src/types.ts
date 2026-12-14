export type UserRole = 'admin' | 'store_partner';

export type SupportedLocale = 'en' | 'gu' | 'hi' | 'mr';

export type ThemeMode = 'light' | 'dark';

export type AccentPresetId = 'saffron' | 'terracotta' | 'phudina' | 'indigo' | 'emerald';

export type SnackCategory = 'sev' | 'chawana_mix' | 'tumtum_kurkure' | 'chakri_gathiya' | 'wafers';

export type PackWeightGrams = 250 | 500 | 1000 | 5000;

export type OrderStatus = 'pending' | 'packed' | 'dispatched' | 'delivered' | 'cancelled';

export type DeliverySlot = 'tomorrow_morning' | 'afternoon_route' | 'urgent';

export type BillPaymentStatus = 'unpaid' | 'paid' | 'overdue';

export interface UserProfile {
  id: string;
  clerkUserId: string;
  role: UserRole;
  fullName: string;
  email: string;
  phone: string;
  storeId: string | null;
  onboardingCompleted: boolean;
  createdAt: string;
}

export interface StorePartner {
  id: string;
  ownerName: string;
  storeName: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  latitude?: number;
  longitude?: number;
  createdAt: string;
}

export interface SnackItem {
  id: string;
  code: string;
  name: string;
  category: SnackCategory;
  packWeightGrams: PackWeightGrams;
  unitPriceInr: number;
  availableStockKg: number;
  lowStockThresholdKg: number;
  isActive: boolean;
  updatedAt: string;
}

export interface OrderItem {
  snackId: string;
  snackName: string;
  packWeightGrams: PackWeightGrams;
  quantityPacks: number;
  unitPriceInr: number;
  lineWeightKg: number;
  lineTotalInr: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  storeId: string;
  storeName: string;
  storeAddress: string;
  storePhone: string;
  items: OrderItem[];
  totalPacks: number;
  totalWeightKg: number;
  subtotalInr: number;
  status: OrderStatus;
  deliverySlot: DeliverySlot;
  notes?: string;
  idempotencyKey: string;
  createdAt: string;
  updatedAt: string;
}

export interface WholesaleBill {
  id: string;
  billNumber: string;
  orderId: string;
  orderNumber: string;
  storeId: string;
  storeName: string;
  storeAddress: string;
  storePhone: string;
  items: OrderItem[];
  subtotalInr: number;
  /** GST-ready fields: kept disabled (0) until business enables GST later */
  taxEnabled: boolean;
  gstin?: string | null;
  cgstRate: number;
  sgstRate: number;
  cgstAmountInr: number;
  sgstAmountInr: number;
  grandTotalInr: number;
  paymentStatus: BillPaymentStatus;
  issuedAt: string;
}

export interface BackupRecord {
  id: string;
  adminUserId: string;
  storageKey: string;
  checksumSha256: string;
  recordCount: number;
  cutoffDateIso: string;
  verified: boolean;
  createdAt: string;
}
