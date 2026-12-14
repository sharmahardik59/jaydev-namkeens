import { useCallback, useEffect } from 'react';
import auth from '@react-native-firebase/auth';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';

const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';

export function useFirebaseGoogleSignIn() {
  useEffect(() => {
    try {
      GoogleSignin.configure(
        WEB_CLIENT_ID
          ? { webClientId: WEB_CLIENT_ID, offlineAccess: false }
          : { offlineAccess: false }
      );
    } catch {
      // Non-blocking if Google Play Services is unavailable
    }
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<{
    ok: boolean;
    idToken?: string;
    fullName?: string;
    message?: string;
  }> => {
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      const idToken = response.data?.idToken;
      const fullName = response.data?.user?.name ?? undefined;
      if (!idToken) {
        return {
          ok: false,
          message:
            'Google Sign-In needs the release SHA-1 fingerprint & Web Client ID configured in Firebase Console. Please use Email/Mobile Sign-In in the meantime.',
        };
      }
      try {
        const googleCredential = auth.GoogleAuthProvider.credential(idToken);
        const userCredential = await auth().signInWithCredential(googleCredential);
        const firebaseIdToken = await userCredential.user.getIdToken();
        return { ok: true, idToken: firebaseIdToken, fullName: userCredential.user.displayName ?? fullName };
      } catch {
        // Fallback: pass Google OAuth ID token directly to backend /v1/auth/google
        return { ok: true, idToken, fullName };
      }
    } catch (err) {
      const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: unknown }).code) : '';
      if (code === statusCodes.SIGN_IN_CANCELLED) {
        return { ok: false, message: 'Google sign-in was cancelled.' };
      }
      if (code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        return { ok: false, message: 'Google Play Services is not available on this device.' };
      }
      return {
        ok: false,
        message:
          'Google Sign-In is not yet linked to this APK fingerprint in Firebase Console. Please sign in with your Email or Mobile number.',
      };
    }
  }, []);

  return { signInWithGoogle };
}
