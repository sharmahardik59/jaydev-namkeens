import { MMKV } from 'react-native-mmkv';
import type { AccentPresetId, ThemeMode } from '@jaydev/design-tokens';
import type { SupportedLocale } from '@jaydev/i18n';

export const appStorage = new MMKV({ id: 'jaydev-namkeens-prefs' });

export const prefsStorage = {
  getThemeMode: (): ThemeMode => (appStorage.getString('theme_mode') === 'dark' ? 'dark' : 'light'),
  setThemeMode: (mode: ThemeMode) => appStorage.set('theme_mode', mode),
  getAccentPreset: (): AccentPresetId => (appStorage.getString('accent_preset') as AccentPresetId) || 'saffron',
  setAccentPreset: (preset: AccentPresetId) => appStorage.set('accent_preset', preset),
  getLocale: (): SupportedLocale => (appStorage.getString('locale') as SupportedLocale) || 'en',
  setLocale: (locale: SupportedLocale) => appStorage.set('locale', locale),
};
