import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDB0x0mN1tuHTXetH0gFTclOob_zEvYQjE',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'jaydev-namkeen.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'jaydev-namkeen',
  storageBucket: 'jaydev-namkeen.firebasestorage.app',
  messagingSenderId: '888217808959',
};

export function getFirebaseAuthInstance() {
  const app = getApps().length ? getApps()[0]! : initializeApp(firebaseConfig);
  return getAuth(app);
}

export function subscribeFirebaseAuth(callback: (user: User | null) => void) {
  const auth = getFirebaseAuthInstance();
  return onAuthStateChanged(auth, callback);
}

export async function consumeFirebaseRedirectResult(): Promise<User | null> {
  try {
    const auth = getFirebaseAuthInstance();
    const res = await getRedirectResult(auth);
    return res?.user ?? null;
  } catch {
    return null;
  }
}

export function mapFirebaseAuthError(err: unknown): string {
  const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: unknown }).code) : '';
  switch (code) {
    case 'auth/unauthorized-domain':
      return 'This web domain is not yet allowed in Google sign-in settings. Please add jaydev-namkeen.pages.dev to Firebase Authorized Domains.';
    case 'auth/operation-not-allowed':
      return 'Google sign-in is not turned on yet in Firebase Authentication.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in window was closed before finishing. Please try again.';
    case 'auth/network-request-failed':
      return 'Could not connect to Google right now. Please check your internet connection.';
    default:
      return 'Unable to complete Google sign-in right now. Please try again.';
  }
}

export async function signInWithFirebaseGoogle(): Promise<{ ok: boolean; user?: User; redirecting?: boolean; message?: string }> {
  const auth = getFirebaseAuthInstance();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const cred = await signInWithPopup(auth, provider);
    return { ok: true, user: cred.user };
  } catch (err) {
    const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: unknown }).code) : '';
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, provider);
      return { ok: true, redirecting: true };
    }
    return { ok: false, message: mapFirebaseAuthError(err) };
  }
}

export async function signOutFirebase() {
  try {
    await signOut(getFirebaseAuthInstance());
  } catch {
    // Ignore if already signed out
  }
}
