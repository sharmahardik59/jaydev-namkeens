export type AppPlatform = 'web' | 'android' | 'ios';

export interface AppRuntimeFlags {
  maintenanceEnabled: boolean;
  comingSoonEnabled: boolean;
  versionCheckEnabled: boolean;
  forceUpdateEnabled: boolean;
  softUpdateEnabled: boolean;
  webReloadRequired: boolean;
  maintenanceTitle: string;
  maintenanceMessage: string;
  comingSoonTitle: string;
  comingSoonMessage: string;
  expectedReturnText: string;
  supportPhone: string;
  minSupportedVersion: string;
  latestVersion: string;
  updateTitle: string;
  updateMessage: string;
  androidStoreUrl: string;
  iosStoreUrl: string;
  updatedAt: string;
}

export type AppGateDecisionType =
  | 'allow'
  | 'block_maintenance'
  | 'block_coming_soon'
  | 'block_force_update'
  | 'prompt_soft_update';

export interface AppGateDecision {
  decision: AppGateDecisionType;
  canAccessApp: boolean;
  title?: string;
  message?: string;
  expectedReturnText?: string;
  supportPhone?: string;
  storeUrl?: string;
  currentVersion?: string;
  targetVersion?: string;
  webReloadRequired?: boolean;
}

/**
 * All feature/gate flags strictly default to false so the app remains
 * accessible until an administrator explicitly turns a gate on.
 */
export const DEFAULT_APP_RUNTIME_FLAGS: AppRuntimeFlags = {
  maintenanceEnabled: false,
  comingSoonEnabled: false,
  versionCheckEnabled: false,
  forceUpdateEnabled: false,
  softUpdateEnabled: false,
  webReloadRequired: false,
  maintenanceTitle: 'We Are Upgrading Jaydev Namkeens',
  maintenanceMessage:
    'The app is temporarily unavailable while we complete scheduled improvements. Please check back shortly.',
  comingSoonTitle: 'Coming Soon',
  comingSoonMessage:
    'Jaydev Namkeens Wholesale Ordering is getting ready to launch. Thank you for your patience!',
  expectedReturnText: '',
  supportPhone: '+91 98250 00000',
  minSupportedVersion: '1.0.0',
  latestVersion: '1.0.0',
  updateTitle: 'Update Available',
  updateMessage:
    'A newer version of Jaydev Namkeens is ready with important improvements. Please update to continue.',
  androidStoreUrl: 'https://play.google.com/store/apps/details?id=com.jaydevnamkeens.app',
  iosStoreUrl: 'https://apps.apple.com/app/jaydev-namkeens/id0000000000',
  updatedAt: '',
};

function parseSemver(version: string): [number, number, number] {
  const cleaned = version.trim().replace(/^v/i, '').split('-')[0] ?? '0.0.0';
  const parts = cleaned.split('.').map((part) => {
    const n = Number.parseInt(part, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  });
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

export function compareSemver(current: string, target: string): -1 | 0 | 1 {
  const a = parseSemver(current);
  const b = parseSemver(target);
  for (let i = 0; i < 3; i += 1) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    if (av < bv) return -1;
    if (av > bv) return 1;
  }
  return 0;
}

export function normalizeAppRuntimeFlags(partial?: Partial<AppRuntimeFlags> | null): AppRuntimeFlags {
  if (!partial) return { ...DEFAULT_APP_RUNTIME_FLAGS };
  return {
    ...DEFAULT_APP_RUNTIME_FLAGS,
    ...partial,
    maintenanceEnabled: Boolean(partial.maintenanceEnabled ?? false),
    comingSoonEnabled: Boolean(partial.comingSoonEnabled ?? false),
    versionCheckEnabled: Boolean(partial.versionCheckEnabled ?? false),
    forceUpdateEnabled: Boolean(partial.forceUpdateEnabled ?? false),
    softUpdateEnabled: Boolean(partial.softUpdateEnabled ?? false),
    webReloadRequired: Boolean(partial.webReloadRequired ?? false),
  };
}

export function evaluateAppAccess(
  rawFlags: Partial<AppRuntimeFlags> | null | undefined,
  currentVersion: string,
  platform: AppPlatform
): AppGateDecision {
  const flags = normalizeAppRuntimeFlags(rawFlags);

  if (flags.maintenanceEnabled) {
    return {
      decision: 'block_maintenance',
      canAccessApp: false,
      title: flags.maintenanceTitle,
      message: flags.maintenanceMessage,
      expectedReturnText: flags.expectedReturnText,
      supportPhone: flags.supportPhone,
    };
  }

  if (flags.comingSoonEnabled) {
    return {
      decision: 'block_coming_soon',
      canAccessApp: false,
      title: flags.comingSoonTitle,
      message: flags.comingSoonMessage,
      expectedReturnText: flags.expectedReturnText,
      supportPhone: flags.supportPhone,
    };
  }

  if (flags.versionCheckEnabled) {
    const storeUrl =
      platform === 'ios'
        ? flags.iosStoreUrl
        : platform === 'android'
          ? flags.androidStoreUrl
          : undefined;

    if (flags.forceUpdateEnabled && compareSemver(currentVersion, flags.minSupportedVersion) < 0) {
      return {
        decision: 'block_force_update',
        canAccessApp: false,
        title: flags.updateTitle,
        message: flags.updateMessage,
        storeUrl,
        currentVersion,
        targetVersion: flags.minSupportedVersion,
        webReloadRequired: flags.webReloadRequired,
        supportPhone: flags.supportPhone,
      };
    }

    if (flags.softUpdateEnabled && compareSemver(currentVersion, flags.latestVersion) < 0) {
      return {
        decision: 'prompt_soft_update',
        canAccessApp: true,
        title: flags.updateTitle,
        message: flags.updateMessage,
        storeUrl,
        currentVersion,
        targetVersion: flags.latestVersion,
        webReloadRequired: flags.webReloadRequired,
      };
    }
  }

  return {
    decision: 'allow',
    canAccessApp: true,
  };
}
