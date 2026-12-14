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

export async function consumeFirebaseRedirectResult(): Promise<{ user: User; idToken: string } | null> {
  try {
    const auth = getFirebaseAuthInstance();
    const res = await getRedirectResult(auth);
    if (!res?.user) return null;
    const idToken = await res.user.getIdToken();
    return { user: res.user, idToken };
  } catch {
    return null;
  }
}

export function mapFirebaseAuthError(err: unknown): string {
  const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: unknown }).code) : '';
  switch (code) {
    case 'auth/unauthorized-domain':
      return 'Add jaydev-namkeen.pages.dev to Firebase Console -> Authentication -> Settings -> Authorized domains to enable Google Sign-In.';
    case 'auth/operation-not-allowed':
      return 'Turn on the Google sign-in provider in Firebase Console -> Authentication -> Sign-in method.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in window was closed before finishing. Please try again.';
    case 'auth/network-request-failed':
      return 'Could not connect to Google right now. Please check your internet connection.';
    default:
      return 'Unable to complete Google sign-in right now. Please try email/mobile sign-in or check Firebase Authorized Domains.';
  }
}

export async function signInWithFirebaseGoogle(): Promise<{
  ok: boolean;
  user?: User;
  idToken?: string;
  redirecting?: boolean;
  message?: string;
}> {
  const auth = getFirebaseAuthInstance();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const cred = await signInWithPopup(auth, provider);
    const idToken = await cred.user.getIdToken();
    return { ok: true, user: cred.user, idToken };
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
