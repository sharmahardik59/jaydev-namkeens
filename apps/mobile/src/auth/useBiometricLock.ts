import { useCallback, useEffect, useState } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';
import { resolveDeviceUnlockLabel, type DeviceUnlockCapability } from '@jaydev/domain';
import { appStorage } from '../storage/mmkv';

const BIOMETRIC_ENABLED_KEY = 'quick_unlock_enabled';
const BIOMETRIC_PROMPTED_KEY = 'quick_unlock_prompted';

export function useBiometricLock() {
  const [capability, setCapability] = useState<DeviceUnlockCapability>('none');
  const [enabled, setEnabled] = useState<boolean>(() => Boolean(appStorage.getBoolean(BIOMETRIC_ENABLED_KEY)));
  const [prompted, setPrompted] = useState<boolean>(() => Boolean(appStorage.getBoolean(BIOMETRIC_PROMPTED_KEY)));

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        if (!active) return;
        if (!hasHardware && !isEnrolled) {
          setCapability('none');
          return;
        }
        const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
        if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
          setCapability('face');
        } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
          setCapability('fingerprint');
        } else {
          setCapability('device_pin_pattern');
        }
      } catch {
        if (active) setCapability('none');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const authenticate = useCallback(async (promptMessage = 'Unlock Jaydev Namkeens') => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage,
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });
      return result.success;
    } catch {
      return false;
    }
  }, []);

  const enableFromPromptOrSettings = useCallback(async () => {
    const verified = await authenticate('Confirm to enable Quick Unlock');
    appStorage.set(BIOMETRIC_PROMPTED_KEY, true);
    setPrompted(true);
    if (verified) {
      appStorage.set(BIOMETRIC_ENABLED_KEY, true);
      setEnabled(true);
      return true;
    }
    return false;
  }, [authenticate]);

  const declinePostLoginPrompt = useCallback(() => {
    appStorage.set(BIOMETRIC_PROMPTED_KEY, true);
    appStorage.set(BIOMETRIC_ENABLED_KEY, false);
    setPrompted(true);
    setEnabled(false);
  }, []);

  const disableQuickUnlock = useCallback(() => {
    appStorage.set(BIOMETRIC_ENABLED_KEY, false);
    setEnabled(false);
  }, []);

  return {
    capability,
    capabilityLabel: resolveDeviceUnlockLabel(capability),
    enabled,
    shouldPromptAfterLogin: !prompted && !enabled && capability !== 'none',
    authenticate,
    enableFromPromptOrSettings,
    declinePostLoginPrompt,
    disableQuickUnlock,
  };
}
