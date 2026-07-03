import { Platform } from 'react-native';

export const C = {
  bg: {
    primary: '#F8FAFC',
    card: '#FFFFFF',
  },
  primary: { main: '#3B82F6', light: '#60A5FA', glow: 'rgba(59,130,246,0.15)' },
  secondary: { main: '#6366F1', light: '#818CF8', glow: 'rgba(99,102,241,0.15)' },
  accent: {
    green: '#22C55E',
    yellow: '#F59E0B',
    red: '#EF4444',
    purple: '#8B5CF6',
  },
  text: { primary: '#0F172A', secondary: '#64748B', tertiary: '#94A3B8', muted: '#CBD5E1' },
  border: { light: '#E2E8F0', glow: 'rgba(226,232,240,0.6)' },
  glass: { bg: 'rgba(255,255,255,0.8)', border: 'rgba(226,232,240,0.6)' },
  chart: {
    series1: '#3B82F6',
    series2: '#EC4899',
    series3: '#14B8A6',
    series4: '#8B5CF6',
    series5: '#F97316',
  },
};

export const Sp = {
  xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48,
  cardPad: 20, screenPad: 16,
  r: { sm: 4, md: 8, lg: 12, xl: 16, full: 9999 },
  f: { xs: 10, sm: 12, md: 14, base: 16, lg: 18, xl: 20, xxl: 24, xxxl: 32, hero: 36 },
  w: { reg: '400' as const, med: '500' as const, semi: '600' as const, bold: '700' as const },
};

const tintColorLight = '#3B82F6';
const tintColorDark = '#3B82F6';

export const Colors = {
  light: {
    text: '#0F172A',
    background: '#F8FAFC',
    tint: tintColorLight,
    icon: '#64748B',
    tabIconDefault: '#64748B',
    tabIconSelected: tintColorLight,
    card: '#FFFFFF',
    border: '#E2E8F0',
    textSecondary: '#64748B',
  },
  dark: {
    text: '#0F172A',
    background: '#F8FAFC',
    tint: tintColorDark,
    icon: '#64748B',
    tabIconDefault: '#64748B',
    tabIconSelected: tintColorDark,
    card: '#FFFFFF',
    border: '#E2E8F0',
    textSecondary: '#64748B',
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
