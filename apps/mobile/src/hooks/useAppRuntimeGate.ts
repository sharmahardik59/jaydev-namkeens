import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, Platform } from 'react-native';
import {
  DEFAULT_APP_RUNTIME_FLAGS,
  evaluateAppAccess,
  normalizeAppRuntimeFlags,
  type AppGateDecision,
  type AppRuntimeFlags,
} from '@jaydev/domain';

const MOBILE_APP_VERSION = process.env.EXPO_PUBLIC_APP_VERSION || '1.0.0';

function getEnvFallbackFlags(): AppRuntimeFlags {
  return normalizeAppRuntimeFlags({
    ...DEFAULT_APP_RUNTIME_FLAGS,
    maintenanceEnabled: process.env.EXPO_PUBLIC_MAINTENANCE_ENABLED === 'true',
    comingSoonEnabled: process.env.EXPO_PUBLIC_COMING_SOON_ENABLED === 'true',
    versionCheckEnabled: process.env.EXPO_PUBLIC_VERSION_CHECK_ENABLED === 'true',
    forceUpdateEnabled: process.env.EXPO_PUBLIC_FORCE_UPDATE_ENABLED === 'true',
    softUpdateEnabled: process.env.EXPO_PUBLIC_SOFT_UPDATE_ENABLED === 'true',
  });
}

export function useAppRuntimeGate() {
  const [flags, setFlags] = useState<AppRuntimeFlags>(() => getEnvFallbackFlags());
  const [checking, setChecking] = useState<boolean>(false);
  const [softDismissed, setSoftDismissed] = useState<boolean>(false);

  const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:8787';

  const refresh = useCallback(async () => {
    setChecking(true);
    try {
      const resp = await fetch(`${apiBaseUrl}/v1/app-config`, { method: 'GET' });
      if (resp.ok) {
        const data = (await resp.json()) as Partial<AppRuntimeFlags>;
        setFlags(normalizeAppRuntimeFlags(data));
      }
    } catch {
      // Retain last known flags (or default-false env fallback) when offline
    } finally {
      setChecking(false);
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    void refresh();
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') void refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const platform = Platform.OS === 'ios' ? 'ios' : 'android';
  const decision: AppGateDecision = useMemo(
    () => evaluateAppAccess(flags, MOBILE_APP_VERSION, platform),
    [flags, platform]
  );

  return {
    appVersion: MOBILE_APP_VERSION,
    flags,
    decision,
    checking,
    softDismissed,
    dismissSoftUpdate: () => setSoftDismissed(true),
    refresh,
  };
}
