import { useCallback, useState } from 'react';
import { resolveTheme, type AccentPresetId, type ThemeMode } from '@jaydev/design-tokens';
import { prefsStorage } from '../storage/mmkv';

export function useThemeController() {
  const [mode, setModeState] = useState<ThemeMode>(() => prefsStorage.getThemeMode());
  const [accentId, setAccentState] = useState<AccentPresetId>(() => prefsStorage.getAccentPreset());

  const setMode = useCallback((next: ThemeMode) => {
    prefsStorage.setThemeMode(next);
    setModeState(next);
  }, []);

  const setAccentId = useCallback((next: AccentPresetId) => {
    prefsStorage.setAccentPreset(next);
    setAccentState(next);
  }, []);

  const toggleMode = useCallback(() => setMode(mode === 'light' ? 'dark' : 'light'), [mode, setMode]);

  return { mode, setMode, toggleMode, accentId, setAccentId, theme: resolveTheme(mode, accentId) };
}
