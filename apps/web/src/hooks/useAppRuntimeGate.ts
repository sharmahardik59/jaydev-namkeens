import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_APP_RUNTIME_FLAGS,
  evaluateAppAccess,
  normalizeAppRuntimeFlags,
  type AppGateDecision,
  type AppRuntimeFlags,
} from '@jaydev/domain';

const WEB_APP_VERSION = import.meta.env.VITE_APP_VERSION || '1.0.0';

function getEnvFallbackFlags(): AppRuntimeFlags {
  return normalizeAppRuntimeFlags({
    ...DEFAULT_APP_RUNTIME_FLAGS,
    maintenanceEnabled: import.meta.env.VITE_MAINTENANCE_ENABLED === 'true',
    comingSoonEnabled: import.meta.env.VITE_COMING_SOON_ENABLED === 'true',
    versionCheckEnabled: import.meta.env.VITE_VERSION_CHECK_ENABLED === 'true',
    forceUpdateEnabled: import.meta.env.VITE_FORCE_UPDATE_ENABLED === 'true',
    softUpdateEnabled: import.meta.env.VITE_SOFT_UPDATE_ENABLED === 'true',
  });
}

export function useAppRuntimeGate() {
  const [flags, setFlags] = useState<AppRuntimeFlags>(() => getEnvFallbackFlags());
  const [checking, setChecking] = useState<boolean>(false);
  const [softDismissed, setSoftDismissed] = useState<boolean>(false);

  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787';

  const refresh = useCallback(async () => {
    setChecking(true);
    try {
      const resp = await fetch(`${apiBaseUrl}/v1/app-config`, {
        method: 'GET',
        cache: 'no-store',
      });
      if (resp.ok) {
        const data = (await resp.json()) as Partial<AppRuntimeFlags>;
        setFlags(normalizeAppRuntimeFlags(data));
      }
    } catch {
      // Keep last known flags (or default-false env fallback) when offline
    } finally {
      setChecking(false);
    }
  }, [apiBaseUrl]);

  const updateFlags = useCallback(
    async (patch: Partial<AppRuntimeFlags>, authToken?: string): Promise<boolean> => {
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (authToken) headers.Authorization = `Bearer ${authToken}`;
        const resp = await fetch(`${apiBaseUrl}/v1/admin/app-config`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify(patch),
        });
        if (!resp.ok) return false;
        const updated = (await resp.json()) as Partial<AppRuntimeFlags>;
        setFlags(normalizeAppRuntimeFlags(updated));
        return true;
      } catch {
        return false;
      }
    },
    [apiBaseUrl]
  );

  useEffect(() => {
    void refresh();
    const onFocus = () => void refresh();
    window.addEventListener('focus', onFocus);
    const timer = window.setInterval(() => void refresh(), 60_000);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.clearInterval(timer);
    };
  }, [refresh]);

  const decision: AppGateDecision = useMemo(
    () => evaluateAppAccess(flags, WEB_APP_VERSION, 'web'),
    [flags]
  );

  return {
    appVersion: WEB_APP_VERSION,
    flags,
    decision,
    checking,
    softDismissed,
    dismissSoftUpdate: () => setSoftDismissed(true),
    refresh,
    updateFlags,
  };
}
