import { useCallback, useEffect, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import type { StoreProfile, UserProfile, UserRole } from '@jaydev/domain';
import { useFirebaseGoogleSignIn } from './useFirebaseGoogleSignIn';

const TOKEN_KEY = 'jn_mobile_auth_token';
const USER_KEY = 'jn_mobile_auth_user';
const STORE_KEY = 'jn_mobile_auth_store';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL || 'https://jaydev-namkeens-api.jaydev-namkeens.workers.dev';

export interface MobileAuthResult {
  ok: boolean;
  message?: string;
  verificationCode?: string;
  user?: UserProfile;
}

export function useMobileAuth() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [store, setStore] = useState<StoreProfile | null>(null);
  const [hydrating, setHydrating] = useState<boolean>(true);
  const { signInWithGoogle: triggerNativeGoogle } = useFirebaseGoogleSignIn();

  const persistSession = useCallback(
    async (nextToken: string, nextUser: UserProfile, nextStore: StoreProfile | null) => {
      setToken(nextToken);
      setUser(nextUser);
      setStore(nextStore);
      try {
        await SecureStore.setItemAsync(TOKEN_KEY, nextToken);
        await SecureStore.setItemAsync(USER_KEY, JSON.stringify(nextUser));
        if (nextStore) await SecureStore.setItemAsync(STORE_KEY, JSON.stringify(nextStore));
        else await SecureStore.deleteItemAsync(STORE_KEY);
      } catch {
        // Non-blocking fallback
      }
    },
    []
  );

  const clearSession = useCallback(async () => {
    setToken(null);
    setUser(null);
    setStore(null);
    try {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      await SecureStore.deleteItemAsync(USER_KEY);
      await SecureStore.deleteItemAsync(STORE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const savedToken = await SecureStore.getItemAsync(TOKEN_KEY);
        const savedUserRaw = await SecureStore.getItemAsync(USER_KEY);
        const savedStoreRaw = await SecureStore.getItemAsync(STORE_KEY);
        if (!active) return;

        if (savedToken && savedUserRaw) {
          setToken(savedToken);
          setUser(JSON.parse(savedUserRaw) as UserProfile);
          if (savedStoreRaw) setStore(JSON.parse(savedStoreRaw) as StoreProfile);

          // Refresh profile silently in background
          try {
            const resp = await fetch(`${API_BASE_URL}/v1/auth/me`, {
              headers: { Authorization: `Bearer ${savedToken}` },
            });
            if (resp.ok) {
              const data = (await resp.json()) as { user?: UserProfile; store?: StoreProfile | null };
              if (active && data.user) {
                await persistSession(savedToken, data.user, data.store ?? null);
              }
            } else if (resp.status === 401 && active) {
              await clearSession();
            }
          } catch {
            // Retain cached offline session
          }
        }
      } catch {
        // Ignore SecureStore read failures on first launch
      } finally {
        if (active) setHydrating(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [clearSession, persistSession]);

  const isSignedIn = Boolean(token && user);
  const role: UserRole = user?.role === 'admin' ? 'admin' : 'store_partner';
  const needsStoreOnboarding = isSignedIn && role === 'store_partner' && !user?.onboardingCompleted;

  const authHeaders = useMemo<Record<string, string>>(
    () => (token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' }),
    [token]
  );

  const signInWithPassword = useCallback(
    async (identifier: string, password: string): Promise<MobileAuthResult> => {
      try {
        const resp = await fetch(`${API_BASE_URL}/v1/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier, password }),
        });
        const data = (await resp.json()) as {
          ok?: boolean;
          token?: string;
          user?: UserProfile;
          store?: StoreProfile | null;
          message?: string;
        };
        if (resp.ok && data.ok && data.token && data.user) {
          await persistSession(data.token, data.user, data.store ?? null);
          return { ok: true, user: data.user };
        }
        return { ok: false, message: data.message || 'Invalid email, mobile number, or password.' };
      } catch {
        return { ok: false, message: 'Cannot connect to server. Please check your internet connection.' };
      }
    },
    [persistSession]
  );

  const signUpWithPassword = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
      confirmPassword: string;
    }): Promise<MobileAuthResult> => {
      try {
        const resp = await fetch(`${API_BASE_URL}/v1/auth/signup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = (await resp.json()) as {
          ok?: boolean;
          token?: string;
          user?: UserProfile;
          store?: StoreProfile | null;
          message?: string;
        };
        if (resp.ok && data.ok && data.token && data.user) {
          await persistSession(data.token, data.user, data.store ?? null);
          return { ok: true, user: data.user, message: 'Account created!' };
        }
        return { ok: false, message: data.message || 'Could not create your account.' };
      } catch {
        return { ok: false, message: 'Cannot connect to server. Please try again.' };
      }
    },
    [persistSession]
  );

  const requestPasswordReset = useCallback(async (identifier: string): Promise<MobileAuthResult> => {
    try {
      const resp = await fetch(`${API_BASE_URL}/v1/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier }),
      });
      const data = (await resp.json()) as { ok?: boolean; message?: string; verificationCode?: string };
      if (resp.ok && data.ok) {
        return { ok: true, message: data.message, verificationCode: data.verificationCode };
      }
      return { ok: false, message: data.message || 'Account not found for that email or mobile number.' };
    } catch {
      return { ok: false, message: 'Cannot connect to server. Please try again.' };
    }
  }, []);

  const completePasswordReset = useCallback(
    async (
      identifier: string,
      code: string,
      newPassword: string,
      confirmPassword: string
    ): Promise<MobileAuthResult> => {
      try {
        const resp = await fetch(`${API_BASE_URL}/v1/auth/reset-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier, code, newPassword, confirmPassword }),
        });
        const data = (await resp.json()) as {
          ok?: boolean;
          token?: string;
          user?: UserProfile;
          store?: StoreProfile | null;
          message?: string;
        };
        if (resp.ok && data.ok && data.token && data.user) {
          await persistSession(data.token, data.user, data.store ?? null);
          return { ok: true, user: data.user, message: data.message || 'Password updated!' };
        }
        return { ok: false, message: data.message || 'Invalid or expired verification code.' };
      } catch {
        return { ok: false, message: 'Cannot connect to server. Please try again.' };
      }
    },
    [persistSession]
  );

  const signInWithGoogle = useCallback(async (): Promise<MobileAuthResult> => {
    const g = await triggerNativeGoogle();
    if (!g.ok || !g.idToken) {
      return { ok: false, message: g.message || 'Could not complete Google Sign-In.' };
    }
    try {
      const resp = await fetch(`${API_BASE_URL}/v1/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: g.idToken, fullName: g.fullName }),
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        token?: string;
        user?: UserProfile;
        store?: StoreProfile | null;
        message?: string;
      };
      if (resp.ok && data.ok && data.token && data.user) {
        await persistSession(data.token, data.user, data.store ?? null);
        return { ok: true, user: data.user };
      }
      return { ok: false, message: data.message || 'Google Sign-In verification failed.' };
    } catch {
      return { ok: false, message: 'Cannot connect to server for Google Sign-In.' };
    }
  }, [triggerNativeGoogle, persistSession]);

  const completeStoreOnboarding = useCallback(
    async (values: {
      ownerName: string;
      storeName: string;
      phone: string;
      address: string;
      city: string;
      pincode: string;
    }): Promise<MobileAuthResult> => {
      if (!token || !user) return { ok: false, message: 'Please sign in first.' };
      try {
        const resp = await fetch(`${API_BASE_URL}/v1/stores/register`, {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify(values),
        });
        const data = (await resp.json()) as StoreProfile & { message?: string };
        if (resp.ok && data.id) {
          const updatedUser: UserProfile = { ...user, storeId: data.id, onboardingCompleted: true };
          await persistSession(token, updatedUser, data);
          return { ok: true, user: updatedUser };
        }
        return { ok: false, message: data.message || 'Could not save store profile.' };
      } catch {
        return { ok: false, message: 'Cannot connect to server. Please try again.' };
      }
    },
    [token, user, authHeaders, persistSession]
  );

  return {
    token,
    user,
    store,
    hydrating,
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
    signOut: clearSession,
  };
}
