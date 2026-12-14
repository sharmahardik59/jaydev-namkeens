import { useCallback, useEffect } from 'react';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { useOAuth } from '@clerk/clerk-expo';

WebBrowser.maybeCompleteAuthSession();

export function useGoogleSignIn() {
  const { startOAuthFlow } = useOAuth({ strategy: 'oauth_google' });

  useEffect(() => {
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const redirectUrl = Linking.createURL('/post-auth', { scheme: 'jaydevnamkeens' });
    const { createdSessionId, setActive } = await startOAuthFlow({ redirectUrl });
    if (createdSessionId && setActive) {
      await setActive({ session: createdSessionId });
      return { ok: true };
    }
    return { ok: false };
  }, [startOAuthFlow]);

  return { signInWithGoogle };
}
