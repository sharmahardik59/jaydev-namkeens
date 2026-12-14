import type { AccentPresetId, ThemeMode } from '@jaydev/design-tokens';
import type { SupportedLocale } from '@jaydev/i18n';

interface SafeStorageLike {
  getString: (key: string) => string | undefined;
  getBoolean: (key: string) => boolean | undefined;
  set: (key: string, value: string | boolean) => void;
}

const memoryFallback = new Map<string, string | boolean>();

let nativeStorage: SafeStorageLike | null = null;
let initialized = false;

function getStorage(): SafeStorageLike {
  if (!initialized) {
    initialized = true;
    try {
      // Lazy require so MMKV native module never crashes app startup if unavailable
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { MMKV } = require('react-native-mmkv') as { MMKV: new (opts: { id: string }) => SafeStorageLike };
      nativeStorage = new MMKV({ id: 'jaydev-namkeens-prefs' });
    } catch {
      nativeStorage = null;
    }
  }

  if (nativeStorage) return nativeStorage;

  return {
    getString: (key) => {
      const val = memoryFallback.get(key);
      return typeof val === 'string' ? val : undefined;
    },
    getBoolean: (key) => {
      const val = memoryFallback.get(key);
      return typeof val === 'boolean' ? val : undefined;
    },
    set: (key, value) => {
      memoryFallback.set(key, value);
    },
  };
}

export const appStorage: SafeStorageLike = {
  getString: (key) => {
    try {
      return getStorage().getString(key);
    } catch {
      return undefined;
    }
  },
  getBoolean: (key) => {
    try {
      return getStorage().getBoolean(key);
    } catch {
      return undefined;
    }
  },
  set: (key, value) => {
    try {
      getStorage().set(key, value);
    } catch {
      memoryFallback.set(key, value);
    }
  },
};

export const prefsStorage = {
  getThemeMode: (): ThemeMode => (appStorage.getString('theme_mode') === 'dark' ? 'dark' : 'light'),
  setThemeMode: (mode: ThemeMode) => appStorage.set('theme_mode', mode),
  getAccentPreset: (): AccentPresetId => (appStorage.getString('accent_preset') as AccentPresetId) || 'saffron',
  setAccentPreset: (preset: AccentPresetId) => appStorage.set('accent_preset', preset),
  getLocale: (): SupportedLocale => (appStorage.getString('locale') as SupportedLocale) || 'en',
  setLocale: (locale: SupportedLocale) => appStorage.set('locale', locale),
};
