export type ThemeMode = 'light' | 'dark';
export type AccentPresetId = 'saffron' | 'terracotta' | 'phudina' | 'indigo' | 'emerald';

export interface AccentPreset {
  id: AccentPresetId;
  label: string;
  lightPrimary: string;
  lightContainer: string;
  darkPrimary: string;
  darkContainer: string;
  swatch: string;
}

export const ACCENT_PRESETS: Record<AccentPresetId, AccentPreset> = {
  saffron: {
    id: 'saffron',
    label: 'Saffron Gold',
    swatch: '#C86A00',
    lightPrimary: '#8E4A00',
    lightContainer: '#B35E00',
    darkPrimary: '#FFB780',
    darkContainer: '#D97716',
  },
  terracotta: {
    id: 'terracotta',
    label: 'Spice Terracotta',
    swatch: '#B8432A',
    lightPrimary: '#9E341E',
    lightContainer: '#B8432A',
    darkPrimary: '#FFB4A2',
    darkContainer: '#C85238',
  },
  phudina: {
    id: 'phudina',
    label: 'Mint Phudina',
    swatch: '#1B7A58',
    lightPrimary: '#146648',
    lightContainer: '#1B7A58',
    darkPrimary: '#86DFB9',
    darkContainer: '#1E8A64',
  },
  indigo: {
    id: 'indigo',
    label: 'Royal Indigo',
    swatch: '#3F4B9B',
    lightPrimary: '#354087',
    lightContainer: '#3F4B9B',
    darkPrimary: '#B8C3FF',
    darkContainer: '#4E5BB5',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    swatch: '#0D7A4B',
    lightPrimary: '#0A643D',
    lightContainer: '#0D7A4B',
    darkPrimary: '#7FE3B1',
    darkContainer: '#128C57',
  },
};

export const SURFACES = {
  light: {
    background: '#FFF8F5',
    surfaceLowest: '#FFFFFF',
    surfaceLow: '#FFF1E9',
    surface: '#FDEADF',
    surfaceHigh: '#F7E5D9',
    surfaceHighest: '#F1DFD4',
    onSurface: '#231A13',
    onSurfaceVariant: '#554336',
    outline: '#887364',
    outlineVariant: '#DBC2B1',
    secondary: '#82542F',
    secondaryContainer: '#FDBF92',
    tertiary: '#005F9D',
    success: '#146C43',
    successContainer: '#D1F2E1',
    warning: '#9A5B00',
    warningContainer: '#FFE8C2',
    error: '#BA1A1A',
    errorContainer: '#FFDAD6',
  },
  dark: {
    background: '#161210',
    surfaceLowest: '#110D0B',
    surfaceLow: '#211A16',
    surface: '#271F1A',
    surfaceHigh: '#322821',
    surfaceHighest: '#3E332B',
    onSurface: '#F1DFD4',
    onSurfaceVariant: '#DBC2B1',
    outline: '#A38C7D',
    outlineVariant: '#554336',
    secondary: '#F7BA8D',
    secondaryContainer: '#693F1C',
    tertiary: '#9CCAFF',
    success: '#7CE3AE',
    successContainer: '#0A3D24',
    warning: '#FFD180',
    warningContainer: '#4D2C00',
    error: '#FFB4AB',
    errorContainer: '#93000A',
  },
} as const;

export const MOTION = {
  stateChangeMs: 100,
  surfaceEnterMs: 240,
  surfaceExitMs: 160,
} as const;

export const RADII = {
  sm: 6,
  default: 10,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export function resolveTheme(mode: ThemeMode, accentId: AccentPresetId) {
  const surface = SURFACES[mode];
  const accent = ACCENT_PRESETS[accentId] ?? ACCENT_PRESETS.saffron;
  return {
    mode,
    accentId: accent.id,
    colors: {
      ...surface,
      primary: mode === 'light' ? accent.lightPrimary : accent.darkPrimary,
      onPrimary: mode === 'light' ? '#FFFFFF' : '#4E2600',
      primaryContainer: mode === 'light' ? accent.lightContainer : accent.darkContainer,
    },
    motion: MOTION,
    radii: RADII,
  };
}
