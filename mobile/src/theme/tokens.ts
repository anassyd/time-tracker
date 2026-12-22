/**
 * Design tokens: the only place raw colors and sizes live.
 * Glassmorphism look mirrored 1:1 from the dashboard (`dashboard/src/styles/index.css`, D-33/D-34).
 */
const palette = {
  blue50: '#EFF6FF',
  blue100: '#DBEAFE',
  blue200: '#BFDBFE',
  blue300: '#93C5FD',
  blue400: '#60A5FA',
  blue500: '#3B82F6',
  blue600: '#2563EB',
  blue700: '#1D4ED8',
  indigo500: '#6366F1',
  indigo600: '#4F46E5',
  violet100: '#EDE9FE',
  violet200: '#DDD6FE',
  violet500: '#8B5CF6',
  violet600: '#7C3AED',
  violet700: '#6D28D9',
  rose100: '#FFE4E6',
  rose200: '#FECDD3',
  rose300: '#FDA4AF',
  rose400: '#FB7185',
  rose500: '#F43F5E',
  rose600: '#E11D48',
  rose700: '#BE123C',
  emerald100: '#D1FAE5',
  emerald200: '#A7F3D0',
  emerald700: '#047857',
  green500: '#22C55E',
  amber100: '#FEF3C7',
  amber200: '#FDE68A',
  amber400: '#FBBF24',
  amber500: '#F59E0B',
  amber700: '#B45309',
  orange500: '#F97316',
  yellow400: '#FACC15',
  pink500: '#EC4899',
  slate100: '#F1F5F9',
  slate200: '#E2E8F0',
  slate300: '#CBD5E1',
  slate400: '#94A3B8',
  slate500: '#64748B',
  slate600: '#475569',
  slate700: '#334155',
  slate900: '#0F172A',
  navy950: '#0B1020',
  navy900: '#111834',
  navy850: '#141A36',
  navy800: '#151B3A',
  white: '#FFFFFF',
  black: '#000000',
  shadowInk: '#1F2963',
} as const;

export interface ColorTokens {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  textOnPrimary: string;
  primary: string;
  primaryPressed: string;
  primarySoft: string;
  accent: string;
  accentPressed: string;
  accentSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  info: string;
  infoSoft: string;
  violet: string;
  violetSoft: string;
  skeleton: string;
  overlay: string;
  shadow: string;
  /** Glass card fill (top → bottom) and its border. */
  glassFillStart: string;
  glassFillEnd: string;
  glassBorder: string;
  /** Solid surface when the user asks for reduced transparency. */
  glassSolid: string;
  /** Strong glass (toasts, active segmented pill). */
  glassStrong: string;
  /** Subtle glass (segmented track, list dividers on glass). */
  glassSubtle: string;
  divider: string;
  fieldFill: string;
  focusRing: string;
  tabBar: string;
  logoInner: string;
  online: string;
  onBreak: string;
  /** Ring around presence dots. */
  dotRing: string;
}

export const lightColors: ColorTokens = {
  background: '#E9EBFA',
  surface: palette.white,
  surfaceMuted: 'rgba(255, 255, 255, 0.5)',
  border: 'rgba(255, 255, 255, 0.7)',
  text: palette.slate900,
  textMuted: palette.slate600,
  textSubtle: palette.slate500,
  textOnPrimary: palette.white,
  primary: palette.blue600,
  primaryPressed: palette.blue700,
  primarySoft: palette.blue100,
  accent: palette.rose700,
  accentPressed: palette.rose600,
  accentSoft: palette.rose100,
  success: palette.emerald700,
  successSoft: palette.emerald100,
  warning: palette.amber700,
  warningSoft: palette.amber100,
  info: palette.blue700,
  infoSoft: palette.blue100,
  violet: palette.violet700,
  violetSoft: palette.violet100,
  skeleton: 'rgba(255, 255, 255, 0.5)',
  overlay: 'rgba(15, 23, 42, 0.4)',
  shadow: palette.shadowInk,
  glassFillStart: 'rgba(255, 255, 255, 0.62)',
  glassFillEnd: 'rgba(255, 255, 255, 0.38)',
  glassBorder: 'rgba(255, 255, 255, 0.7)',
  glassSolid: 'rgba(255, 255, 255, 0.95)',
  glassStrong: 'rgba(255, 255, 255, 0.85)',
  glassSubtle: 'rgba(255, 255, 255, 0.4)',
  divider: 'rgba(148, 163, 184, 0.25)',
  fieldFill: 'rgba(255, 255, 255, 0.85)',
  focusRing: 'rgba(59, 130, 246, 0.25)',
  tabBar: 'rgba(255, 255, 255, 0.72)',
  logoInner: '#F3F4FC',
  online: palette.green500,
  onBreak: palette.amber400,
  dotRing: palette.white,
};

export const darkColors: ColorTokens = {
  background: palette.navy950,
  surface: 'rgba(255, 255, 255, 0.1)',
  surfaceMuted: 'rgba(255, 255, 255, 0.06)',
  border: 'rgba(255, 255, 255, 0.1)',
  text: palette.slate100,
  textMuted: palette.slate400,
  textSubtle: palette.slate500,
  textOnPrimary: palette.white,
  primary: palette.blue400,
  primaryPressed: palette.blue300,
  primarySoft: 'rgba(59, 130, 246, 0.2)',
  accent: palette.rose300,
  accentPressed: palette.rose400,
  accentSoft: 'rgba(244, 63, 94, 0.2)',
  success: palette.emerald200,
  successSoft: 'rgba(16, 185, 129, 0.2)',
  warning: palette.amber200,
  warningSoft: 'rgba(245, 158, 11, 0.2)',
  info: palette.blue200,
  infoSoft: 'rgba(59, 130, 246, 0.2)',
  violet: palette.violet200,
  violetSoft: 'rgba(139, 92, 246, 0.2)',
  skeleton: 'rgba(255, 255, 255, 0.08)',
  overlay: 'rgba(0, 0, 0, 0.6)',
  shadow: palette.black,
  glassFillStart: 'rgba(255, 255, 255, 0.06)',
  glassFillEnd: 'rgba(255, 255, 255, 0.04)',
  glassBorder: 'rgba(255, 255, 255, 0.1)',
  glassSolid: palette.navy850,
  glassStrong: 'rgba(17, 24, 52, 0.92)',
  glassSubtle: 'rgba(255, 255, 255, 0.06)',
  divider: 'rgba(255, 255, 255, 0.08)',
  fieldFill: 'rgba(255, 255, 255, 0.06)',
  focusRing: 'rgba(96, 165, 250, 0.3)',
  tabBar: 'rgba(17, 24, 52, 0.85)',
  logoInner: palette.navy900,
  online: palette.green500,
  onBreak: palette.amber400,
  dotRing: palette.navy900,
};

/** A gradient = colors plus optional stops (expo-linear-gradient). */
export interface GradientTokens {
  colors: readonly [string, string, ...string[]];
  locations?: readonly [number, number, ...number[]];
}

export interface SceneTokens {
  /** Base page gradient, top-start → bottom-end (dashboard `--surface-bg` last layer). */
  base: GradientTokens;
  /** Radial glows layered on top (RN `backgroundImage`, same values as the dashboard CSS). */
  glows: readonly string[];
  blurTint: 'light' | 'dark';
  shadowOpacity: number;
}

export const lightScene: SceneTokens = {
  base: { colors: ['#F7F8FD', '#E9EBFA', '#E2E0F8', '#D3E0F6'], locations: [0, 0.35, 0.65, 1] },
  glows: [
    'radial-gradient(circle at 0% 100%, rgba(129, 140, 248, 0.55) 0%, rgba(167, 139, 250, 0.3) 30%, transparent 60%)',
    'radial-gradient(circle at 100% 0%, rgba(191, 211, 245, 0.95) 0%, transparent 55%)',
    'radial-gradient(circle at 60% 60%, rgba(199, 196, 250, 0.55) 0%, transparent 45%)',
  ],
  blurTint: 'light',
  shadowOpacity: 0.07,
};

export const darkScene: SceneTokens = {
  base: { colors: [palette.navy950, '#10163A', palette.navy800], locations: [0, 0.5, 1] },
  glows: [
    'radial-gradient(circle at 0% 100%, rgba(99, 102, 241, 0.22) 0%, rgba(139, 92, 246, 0.12) 30%, transparent 60%)',
    'radial-gradient(circle at 85% 0%, rgba(30, 37, 82, 0.9) 0%, transparent 55%)',
  ],
  blurTint: 'dark',
  shadowOpacity: 0.25,
};

/** Brand gradients shared by both schemes. */
export const gradients = {
  primary: { colors: [palette.blue500, palette.blue600] },
  logo: { colors: [palette.blue600, palette.indigo600, palette.violet600], locations: [0, 0.55, 1] },
  clockIn: { colors: [palette.blue500, palette.indigo500] },
  clockOut: { colors: [palette.rose500, palette.violet500] },
  onBreak: { colors: [palette.amber400, palette.orange500] },
} as const satisfies Record<string, GradientTokens>;

/** Pastel initials avatars (dashboard PersonAvatar): [from, to, text]. */
export type AvatarGradient = readonly [from: string, to: string, ink: string];
export const avatarGradients: readonly [AvatarGradient, ...AvatarGradient[]] = [
  ['#BAE6FD', '#93C5FD', '#1E40AF'],
  ['#DDD6FE', '#F5D0FE', '#5B21B6'],
  ['#FEF3C7', '#FED7AA', '#9A3412'],
  ['#D1FAE5', '#99F6E4', '#115E59'],
  ['#FFE4E6', '#FBCFE8', '#9F1239'],
  ['#C7D2FE', '#E9D5FF', '#3730A3'],
];

/** Chart / donut palette (dashboard `--chart-*` and donut segments). */
export const chartColors = {
  blue: palette.blue500,
  violet: palette.violet500,
  donut: [palette.blue500, palette.green500, palette.yellow400, palette.orange500, palette.pink500, palette.violet500],
  logoDot: palette.blue400,
} as const;

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 48 } as const;
export const radius = { sm: 8, md: 12, lg: 16, card: 18, xl: 24, full: 999 } as const;

export const font = {
  size: { tiny: 11, caption: 12, small: 13, body: 15, md: 17, lg: 20, xl: 24, xxl: 28, display: 44 },
  weight: { regular: '400', medium: '500', semibold: '600', bold: '700', heavy: '800' },
} as const;

export const sizes = {
  touch: 48,
  icon: 22,
  iconSm: 16,
  iconButton: 40,
  avatar: 96,
  avatarSm: 44,
  clockButton: 196,
  clockRing: 14,
  progress: 8,
  badgeDot: 6,
  statusDot: 12,
  startBar: 3,
  logo: 56,
  miniBarWidth: 4,
  miniBarHeight: 28,
  ring: 64,
} as const;

export const motion = { fast: 150, normal: 250, pulse: 1200 } as const;

export const blur = { card: 50, strong: 70 } as const;

export const shadows = {
  primary: '0px 6px 16px rgba(37, 99, 235, 0.3)',
  pill: '0px 2px 8px rgba(31, 41, 99, 0.1)',
  card: (opacity: number): string => `0px 8px 30px rgba(31, 41, 99, ${opacity})`,
  focus: (ring: string): string => `0px 0px 0px 3px ${ring}`,
  clock: (color: string): string => `0px 14px 30px ${color}`,
} as const;
