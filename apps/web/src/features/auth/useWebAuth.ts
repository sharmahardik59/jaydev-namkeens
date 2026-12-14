import { useCallback, useEffect, useState } from 'react';
import { useClerk, useSignIn, useUser } from '@clerk/clerk-react';
import type { User as FirebaseUser } from 'firebase/auth';
import type { UserRole } from '@jaydev/domain';
import {
  consumeFirebaseRedirectResult,
  signInWithFirebaseGoogle,
  signOutFirebase,
  subscribeFirebaseAuth,
} from '../../services/firebaseAuth';

const ONBOARDING_STORAGE_KEY = 'jn_store_onboarding_done';

export function useWebAuth() {
  const { isLoaded, signIn, setActive } = useSignIn();
  const { signOut } = useClerk();
  const { user: clerkUser, isSignedIn: clerkSignedIn } = useUser();
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [localOnboardingDone, setLocalOnboardingDone] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [resetStrategy, setResetStrategy] = useState<'reset_password_email_code' | 'reset_password_phone_code'>('reset_password_email_code');

  useEffect(() => {
    void consumeFirebaseRedirectResult().then((redirectUser) => {
      if (redirectUser) setFirebaseUser(redirectUser);
    });
    return subscribeFirebaseAuth((fbUser) => setFirebaseUser(fbUser));
  }, []);

  const isSignedIn = Boolean(clerkSignedIn || firebaseUser);

  const role: UserRole =
    clerkUser?.publicMetadata?.role === 'admin' ? 'admin' : 'store_partner';

  const needsStoreOnboarding =
    isSignedIn &&
    role === 'store_partner' &&
    !Boolean(clerkUser?.publicMetadata?.onboardingCompleted) &&
    !localOnboardingDone;

  const markOnboardingComplete = useCallback(() => {
    setLocalOnboardingDone(true);
    try {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const signInWithPassword = useCallback(
    async (identifier: string, password: string) => {
      if (!isLoaded || !signIn) return { ok: false, message: 'Please wait a moment and try again.' };
      try {
        const result = await signIn.create({ identifier, password });
        if (result.status === 'complete' && result.createdSessionId) {
          await setActive({ session: result.createdSessionId });
          return { ok: true };
        }
        return { ok: false, message: 'Additional verification is required.' };
      } catch {
        return { ok: false, message: 'Invalid email, mobile number, or password.' };
      }
    },
    [isLoaded, signIn, setActive]
  );

  const requestPasswordReset = useCallback(
    async (identifier: string) => {
      if (!isLoaded || !signIn) return { ok: false, message: 'Please wait a moment and try again.' };
      const trimmed = identifier.trim();
      const strategy: 'reset_password_email_code' | 'reset_password_phone_code' =
        trimmed.includes('@') ? 'reset_password_email_code' : 'reset_password_phone_code';
      setResetStrategy(strategy);
      try {
        await signIn.create({ strategy, identifier: trimmed });
        return {
          ok: true,
          message:
            strategy === 'reset_password_email_code'
              ? 'Verification code sent to your email.'
              : 'Verification code sent to your mobile number.',
        };
      } catch {
        return {
          ok: false,
          message: 'We could not find an account with that email or mobile number.',
        };
      }
    },
    [isLoaded, signIn]
  );

  const completePasswordReset = useCallback(
    async (code: string, newPassword: string) => {
      if (!isLoaded || !signIn) return { ok: false, message: 'Please wait a moment and try again.' };
      try {
        const result = await signIn.attemptFirstFactor({
          strategy: resetStrategy,
          code: code.trim(),
          password: newPassword,
        });
        if (result.status === 'complete' && result.createdSessionId) {
          await setActive({ session: result.createdSessionId });
          return { ok: true, message: 'Password updated! You are now signed in.' };
        }
        return { ok: false, message: 'Please complete the remaining verification step.' };
      } catch {
        return { ok: false, message: 'Invalid or expired code, or password did not meet requirements.' };
      }
    },
    [isLoaded, signIn, setActive, resetStrategy]
  );

  const signInWithGoogle = useCallback(async () => {
    return signInWithFirebaseGoogle();
  }, []);

  const signOutUser = useCallback(async () => {
    await signOutFirebase();
    setFirebaseUser(null);
    if (clerkSignedIn) {
      await signOut({ redirectUrl: '/sign-in' });
    }
  }, [clerkSignedIn, signOut]);

  return {
    user: clerkUser,
    firebaseUser,
    isSignedIn,
    role,
    needsStoreOnboarding,
    markOnboardingComplete,
    signInWithPassword,
    requestPasswordReset,
    completePasswordReset,
    signInWithGoogle,
    signOutUser,
  };
}
