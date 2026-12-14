import type { AccentPresetId, ThemeMode } from '@jaydev/design-tokens';
import type { SupportedLocale } from '@jaydev/i18n';

const memoryStore = new Map<string, string | boolean>();

export const appStorage = {
  getString: (key: string): string | undefined => {
    const val = memoryStore.get(key);
    return typeof val === 'string' ? val : undefined;
  },
  getBoolean: (key: string): boolean | undefined => {
    const val = memoryStore.get(key);
    return typeof val === 'boolean' ? val : undefined;
  },
  set: (key: string, value: string | boolean): void => {
    memoryStore.set(key, value);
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
