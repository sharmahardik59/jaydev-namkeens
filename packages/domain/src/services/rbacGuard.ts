import type { UserProfile } from '../types';

export const MAX_ADMIN_ACCOUNTS = 2;

export function canAddAdminAccount(currentAdminCount: number): boolean {
  return currentAdminCount < MAX_ADMIN_ACCOUNTS;
}

export function canAccessOrder(user: UserProfile, orderStoreId: string): boolean {
  if (user.role === 'admin') return true;
  return Boolean(user.storeId && user.storeId === orderStoreId);
}

export function canAccessBill(user: UserProfile, billStoreId: string): boolean {
  if (user.role === 'admin') return true;
  return Boolean(user.storeId && user.storeId === billStoreId);
}

export function canManageMainStock(user: UserProfile): boolean {
  return user.role === 'admin';
}

export function requiresStoreOnboarding(user: UserProfile): boolean {
  return user.role === 'store_partner' && (!user.onboardingCompleted || !user.storeId);
}

export function canOpenDeepLink(user: UserProfile, path: string): boolean {
  if (path.startsWith('/inventory') || path.startsWith('/admin')) {
    return user.role === 'admin';
  }
  return true;
}
