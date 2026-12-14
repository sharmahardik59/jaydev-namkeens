import { useCallback, useEffect, useState } from 'react';
import { resolveTheme, type AccentPresetId, type ThemeMode } from '@jaydev/design-tokens';

const MODE_KEY = 'jn_theme_mode';
const ACCENT_KEY = 'jn_accent_preset';

export function useThemeController() {
  const [mode, setMode] = useState<ThemeMode>(() => (localStorage.getItem(MODE_KEY) === 'dark' ? 'dark' : 'light'));
  const [accentId, setAccentId] = useState<AccentPresetId>(
    () => (localStorage.getItem(ACCENT_KEY) as AccentPresetId) || 'saffron'
  );

  const theme = resolveTheme(mode, accentId);

  useEffect(() => {
    localStorage.setItem(MODE_KEY, mode);
    localStorage.setItem(ACCENT_KEY, accentId);
    const root = document.documentElement;
    root.classList.toggle('dark', mode === 'dark');
    root.style.setProperty('--jn-bg', theme.colors.background);
    root.style.setProperty('--jn-surface-lowest', theme.colors.surfaceLowest);
    root.style.setProperty('--jn-surface-low', theme.colors.surfaceLow);
    root.style.setProperty('--jn-surface-high', theme.colors.surfaceHigh);
    root.style.setProperty('--jn-primary', theme.colors.primary);
    root.style.setProperty('--jn-on-primary', theme.colors.onPrimary);
    root.style.setProperty('--jn-on-surface', theme.colors.onSurface);
    root.style.setProperty('--jn-on-surface-variant', theme.colors.onSurfaceVariant);
    root.style.setProperty('--jn-outline', theme.colors.outlineVariant);
  }, [mode, accentId, theme]);

  const toggleMode = useCallback(() => setMode((m) => (m === 'light' ? 'dark' : 'light')), []);

  return { mode, setMode, toggleMode, accentId, setAccentId, theme };
}
