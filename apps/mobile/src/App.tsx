import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ClerkLoaded, ClerkProvider, SignedIn, SignedOut, useSignIn, useUser } from '@clerk/clerk-expo';
import { NavigationContainer } from '@react-navigation/native';
import { DICTIONARIES } from '@jaydev/i18n';
import { clerkTokenCache } from './auth/tokenCache';
import { useFirebaseGoogleSignIn } from './auth/useFirebaseGoogleSignIn';
import { useBiometricLock } from './auth/useBiometricLock';
import { useAppRuntimeGate } from './hooks/useAppRuntimeGate';
import { useNetworkSync } from './hooks/useNetworkSync';
import { useThemeController } from './hooks/useThemeController';
import { appLinking } from './navigation/linking';
import { initNotifications } from './services/notifications';
import { AppDialog } from './components/common/AppDialog';
import { AppGateBlocker, SoftUpdateBanner } from './components/common/AppGateBlocker';
import { KeyboardSafeScreen } from './components/common/KeyboardSafeScreen';
import { ReachabilityBar } from './components/common/ReachabilityBar';
import { SignInScreen } from './features/auth/SignInScreen';
import { StoreOnboardingScreen } from './features/auth/StoreOnboardingScreen';
import { PaginatedOrdersList } from './features/orders/PaginatedOrdersList';

const CLERK_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || 'pk_test_c2VjdXJlLW11dHQtNzQ2Ni5jbGVyay5hY2NvdW50cy5kZXYk';

const MobileContent: React.FC = () => {
  const { theme } = useThemeController();
  const { signIn, setActive } = useSignIn();
  const { user } = useUser();
  const { signInWithGoogle } = useFirebaseGoogleSignIn();
  const { isOnline } = useNetworkSync();
  const biometric = useBiometricLock();
  const runtimeGate = useAppRuntimeGate();
  const [resetStrategy, setResetStrategy] = useState<'reset_password_email_code' | 'reset_password_phone_code'>('reset_password_email_code');
  const t = DICTIONARIES.en;

  useEffect(() => {
    if (!runtimeGate.decision.canAccessApp) return;
    let cleanup: (() => void) | undefined;
    void initNotifications().then((fn) => { cleanup = fn; });
    return () => cleanup?.();
  }, [runtimeGate.decision.canAccessApp]);

  // Hard full-app block BEFORE NavigationContainer & deep links so nothing is reachable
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

  const needsOnboarding = !Boolean(user?.publicMetadata?.onboardingCompleted);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ReachabilityBar isOnline={isOnline} onlineText={t.statusOnline} offlineText={t.statusOffline} />
      {runtimeGate.decision.decision === 'prompt_soft_update' && !runtimeGate.softDismissed && (
        <SoftUpdateBanner
          decision={runtimeGate.decision}
          primaryColor={theme.colors.primary}
          onDismiss={runtimeGate.dismissSoftUpdate}
        />
      )}
      <NavigationContainer linking={appLinking}>
        <SignedOut>
          <KeyboardSafeScreen backgroundColor={theme.colors.background}>
            <SignInScreen
              t={t}
              primaryColor={theme.colors.primary}
              onPasswordSignIn={async (identifier, password) => {
                if (!signIn) return;
                const res = await signIn.create({ identifier, password });
                if (res.status === 'complete' && res.createdSessionId) {
                  await setActive({ session: res.createdSessionId });
                }
              }}
              onRequestPasswordReset={async (identifier) => {
                if (!signIn) return false;
                const trimmed = identifier.trim();
                const strategy = trimmed.includes('@') ? 'reset_password_email_code' : 'reset_password_phone_code';
                setResetStrategy(strategy);
                try {
                  await signIn.create({ strategy, identifier: trimmed });
                  return true;
                } catch {
                  return false;
                }
              }}
              onCompletePasswordReset={async (code, newPassword) => {
                if (!signIn) return false;
                try {
                  const res = await signIn.attemptFirstFactor({
                    strategy: resetStrategy,
                    code: code.trim(),
                    password: newPassword,
                  });
                  if (res.status === 'complete' && res.createdSessionId) {
                    await setActive({ session: res.createdSessionId });
                    return true;
                  }
                  return false;
                } catch {
                  return false;
                }
              }}
              onGoogleSignIn={() => void signInWithGoogle()}
            />
          </KeyboardSafeScreen>
        </SignedOut>
        <SignedIn>
          {needsOnboarding ? (
            <KeyboardSafeScreen backgroundColor={theme.colors.background}>
              <StoreOnboardingScreen t={t} primaryColor={theme.colors.primary} onComplete={() => {}} />
            </KeyboardSafeScreen>
          ) : (
            <PaginatedOrdersList orders={[]} refreshing={false} onRefresh={() => {}} />
          )}
          <AppDialog
            visible={biometric.shouldPromptAfterLogin}
            title="Enable Quick Unlock?"
            message={`Use ${biometric.capabilityLabel} next time you open Jaydev Namkeens. You can also change this later in Settings.`}
            confirmLabel="Enable Quick Unlock"
            cancelLabel="Not Now"
            primaryColor={theme.colors.primary}
            surfaceColor={theme.colors.surfaceLowest}
            textColor={theme.colors.onSurface}
            onConfirm={() => void biometric.enableFromPromptOrSettings()}
            onCancel={biometric.declinePostLoginPrompt}
          />
        </SignedIn>
      </NavigationContainer>
    </View>
  );
};

export default function App() {
  return (
    <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} tokenCache={clerkTokenCache}>
      <ClerkLoaded>
        <MobileContent />
      </ClerkLoaded>
    </ClerkProvider>
  );
}
