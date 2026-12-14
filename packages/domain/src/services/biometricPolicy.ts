export type DeviceUnlockCapability = 'face' | 'fingerprint' | 'device_pin_pattern' | 'none';

export interface BiometricPreferenceState {
  promptedAfterLogin: boolean;
  enabled: boolean;
  capability: DeviceUnlockCapability;
}

export function resolveDeviceUnlockLabel(capability: DeviceUnlockCapability): string {
  switch (capability) {
    case 'face':
      return 'Face Unlock or Device PIN';
    case 'fingerprint':
      return 'Fingerprint or Device PIN';
    case 'device_pin_pattern':
      return 'Device PIN or Pattern';
    default:
      return 'Not set up on this device';
  }
}

export function shouldShowPostLoginBiometricPrompt(state: BiometricPreferenceState): boolean {
  return !state.promptedAfterLogin && !state.enabled && state.capability !== 'none';
}
