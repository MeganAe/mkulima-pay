import { useColorScheme } from 'react-native';
import { useAppStore } from '../store/useAppStore';

export interface ThemeColors {
  background: string;
  backgroundSecondary: string;
  card: string;
  cardSecondary: string;
  primary: string;
  primaryBright: string;
  primaryDeep: string;
  primarySubtle: string;
  onPrimary: string;
  gold: string;
  goldSubtle: string;
  text: string;
  textSecondary: string;
  textDisabled: string;
  error: string;
  errorSubtle: string;
  border: string;
  borderSubtle: string;
  isDark: boolean;
}

export const DARK_COLORS: ThemeColors = {
  background: '#06130D',
  backgroundSecondary: '#0B1B12',
  card: '#13251B',
  cardSecondary: '#192622',
  primary: '#16C94A',
  primaryBright: '#7CFA27',
  primaryDeep: '#087C32',
  primarySubtle: '#1C472B',
  onPrimary: '#06130D',
  gold: '#E6B832',
  goldSubtle: '#2C2612',
  text: '#F4F8F4',
  textSecondary: '#A8B6AE',
  textDisabled: '#68776E',
  error: '#FF7777',
  errorSubtle: '#2B1517',
  border: '#243C2E',
  borderSubtle: '#1A2D22',
  isDark: true,
};

export const LIGHT_COLORS: ThemeColors = {
  background: '#F6FBF3',
  backgroundSecondary: '#EAF3E5',
  card: '#FFFFFF',
  cardSecondary: '#E4EFE0',
  primary: '#1B5E20',
  primaryBright: '#2E7D32',
  primaryDeep: '#0E3B12',
  primarySubtle: '#D6EBD4',
  onPrimary: '#FFFFFF',
  gold: '#A87900',
  goldSubtle: '#F6ECCB',
  text: '#0C1F13',
  textSecondary: '#3C5445',
  textDisabled: '#7A8E81',
  error: '#C62828',
  errorSubtle: '#FDECEC',
  border: '#C8DAC4',
  borderSubtle: '#DCE9D9',
  isDark: false,
};

// Material Design 3 Expressive varied shape geometry
export const EXPRESSIVE_RADII = {
  cardStandard: 20,
  cardLarge: 28,
  leafTopLeft: 28,
  leafBottomRight: 28,
  leafCornerSmall: 10,
  buttonRest: 16,
  buttonPressed: 26,
  segmentRest: 12,
  segmentActive: 22,
  input: 16,
  sheetTop: 28,
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const FONTS = {
  displayBold: 'Poppins_700Bold',
  displayExtraBold: 'Poppins_800ExtraBold',
  displaySemiBold: 'Poppins_600SemiBold',
  bodyRegular: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
} as const;

export function useAppTheme(): { colors: ThemeColors; scale: number } {
  const systemScheme = useColorScheme();
  const themeMode = useAppStore((s) => s.themeMode);
  const largeText = useAppStore((s) => s.largeText);

  const isDark =
    themeMode === 'dark' ? true : themeMode === 'light' ? false : systemScheme !== 'light';

  return {
    colors: isDark ? DARK_COLORS : LIGHT_COLORS,
    scale: largeText ? 1.16 : 1,
  };
}
