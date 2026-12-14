import { useCallback, useEffect, useMemo, useState } from 'react';
import type { StoreProfile, UserProfile, UserRole } from '@jaydev/domain';
import {
  consumeFirebaseRedirectResult,
  signInWithFirebaseGoogle,
  signOutFirebase,
} from '../../services/firebaseAuth';

const TOKEN_STORAGE_KEY = 'jn_auth_token';
const USER_STORAGE_KEY = 'jn_auth_user';
const STORE_STORAGE_KEY = 'jn_auth_store';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://jaydev-namkeens-api.jaydev-namkeens.workers.dev';

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export interface AuthActionResult {
  ok: boolean;
  message?: string;
  verificationCode?: string;
  redirecting?: boolean;
  user?: UserProfile;
}

export function useWebAuth() {
  const [token, setToken] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [user, setUser] = useState<UserProfile | null>(() => readJson<UserProfile>(USER_STORAGE_KEY));
  const [store, setStore] = useState<StoreProfile | null>(() => readJson<StoreProfile>(STORE_STORAGE_KEY));
  const [hydrating, setHydrating] = useState<boolean>(Boolean(token));

  const persistSession = useCallback((nextToken: string, nextUser: UserProfile, nextStore: StoreProfile | null) => {
    setToken(nextToken);
    setUser(nextUser);
    setStore(nextStore);
    try {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
      window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
      if (nextStore) window.localStorage.setItem(STORE_STORAGE_KEY, JSON.stringify(nextStore));
      else window.localStorage.removeItem(STORE_STORAGE_KEY);
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const clearSession = useCallback(() => {
    setToken(null);
    setUser(null);
    setStore(null);
    try {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.localStorage.removeItem(USER_STORAGE_KEY);
      window.localStorage.removeItem(STORE_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const exchangeGoogleToken = useCallback(
    async (idToken: string, fullName?: string): Promise<AuthActionResult> => {
      try {
        const resp = await fetch(`${API_BASE_URL}/v1/auth/google`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken, fullName }),
        });
        const data = (await resp.json()) as {
          ok?: boolean;
          token?: string;
          user?: UserProfile;
          store?: StoreProfile | null;
          message?: string;
        };
        if (resp.ok && data.ok && data.token && data.user) {
          persistSession(data.token, data.user, data.store ?? null);
          return { ok: true, user: data.user };
        }
        return { ok: false, message: data.message || 'Google sign-in could not be verified.' };
      } catch {
        return { ok: false, message: 'Could not reach Jaydev Namkeens server for Google sign-in.' };
      }
    },
    [persistSession]
  );

  // Hydrate existing session or complete Firebase redirect sign-in
  useEffect(() => {
    let active = true;
    (async () => {
      const redirectRes = await consumeFirebaseRedirectResult();
      if (redirectRes && active) {
        await exchangeGoogleToken(redirectRes.idToken, redirectRes.user.displayName ?? undefined);
        if (active) setHydrating(false);
        return;
      }

      if (!token) {
        if (active) setHydrating(false);
        return;
      }

      try {
        const resp = await fetch(`${API_BASE_URL}/v1/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (resp.ok) {
          const data = (await resp.json()) as { user?: UserProfile; store?: StoreProfile | null };
          if (active && data.user) {
            persistSession(token, data.user, data.store ?? null);
          }
        } else if (resp.status === 401 && active) {
          clearSession();
        }
      } catch {
        // Retain cached session when offline
      } finally {
        if (active) setHydrating(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token, clearSession, exchangeGoogleToken, persistSession]);

  const isSignedIn = Boolean(token && user);
  const role: UserRole = user?.role === 'admin' ? 'admin' : 'store_partner';
  const needsStoreOnboarding = isSignedIn && role === 'store_partner' && !user?.onboardingCompleted;

  const authHeaders = useMemo<Record<string, string>>(
    () => (token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' }),
    [token]
  );

  const signInWithPassword = useCallback(
    async (identifier: string, password: string): Promise<AuthActionResult> => {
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
          persistSession(data.token, data.user, data.store ?? null);
          return { ok: true, user: data.user };
        }
        return { ok: false, message: data.message || 'Invalid email, mobile number, or password.' };
      } catch {
        return { ok: false, message: 'Unable to reach server. Please check your internet connection.' };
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
      storeName?: string;
    }): Promise<AuthActionResult> => {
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
          persistSession(data.token, data.user, data.store ?? null);
          return { ok: true, user: data.user, message: 'Account created! Complete your store details next.' };
        }
        return { ok: false, message: data.message || 'Could not create your account.' };
      } catch {
        return { ok: false, message: 'Unable to reach server. Please try again.' };
      }
    },
    [persistSession]
  );

  const requestPasswordReset = useCallback(async (identifier: string): Promise<AuthActionResult> => {
    try {
      const resp = await fetch(`${API_BASE_URL}/v1/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier }),
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        message?: string;
        verificationCode?: string;
      };
      if (resp.ok && data.ok) {
        return {
          ok: true,
          message: data.message || 'Verification code generated.',
          verificationCode: data.verificationCode,
        };
      }
      return {
        ok: false,
        message: data.message || 'We could not find an account with that email or mobile number.',
      };
    } catch {
      return { ok: false, message: 'Unable to reach server. Please try again.' };
    }
  }, []);

  const completePasswordReset = useCallback(
    async (identifier: string, code: string, newPassword: string, confirmPassword: string): Promise<AuthActionResult> => {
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
          persistSession(data.token, data.user, data.store ?? null);
          return { ok: true, user: data.user, message: data.message || 'Password updated! You are now signed in.' };
        }
        return { ok: false, message: data.message || 'Invalid or expired verification code.' };
      } catch {
        return { ok: false, message: 'Unable to reach server. Please try again.' };
      }
    },
    [persistSession]
  );

  const signInWithGoogle = useCallback(async (): Promise<AuthActionResult> => {
    const fb = await signInWithFirebaseGoogle();
    if (!fb.ok) return { ok: false, message: fb.message };
    if (fb.redirecting) return { ok: true, redirecting: true };
    if (!fb.idToken) return { ok: false, message: 'Google did not return a sign-in token.' };
    return exchangeGoogleToken(fb.idToken, fb.user?.displayName ?? undefined);
  }, [exchangeGoogleToken]);

  const completeStoreOnboarding = useCallback(
    async (values: {
      ownerName: string;
      storeName: string;
      phone: string;
      address: string;
      city: string;
      pincode: string;
    }): Promise<AuthActionResult> => {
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
          persistSession(token, updatedUser, data);
          return { ok: true, user: updatedUser };
        }
        return { ok: false, message: data.message || 'Could not save store details.' };
      } catch {
        return { ok: false, message: 'Unable to reach server. Please try again.' };
      }
    },
    [token, user, authHeaders, persistSession]
  );

  const signOutUser = useCallback(async () => {
    await signOutFirebase();
    clearSession();
  }, [clearSession]);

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
    signOutUser,
  };
}
