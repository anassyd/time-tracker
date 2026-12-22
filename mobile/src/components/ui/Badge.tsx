import { StyleSheet, View } from 'react-native';

import { type ColorTokens, font, radius, space, useTheme } from '@/theme';

import { AppText } from './AppText';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'violet';

const TONES: Readonly<Record<BadgeTone, { bg: keyof ColorTokens; fg: keyof ColorTokens }>> = {
  neutral: { bg: 'surfaceMuted', fg: 'textMuted' },
  primary: { bg: 'infoSoft', fg: 'info' },
  success: { bg: 'successSoft', fg: 'success' },
  warning: { bg: 'warningSoft', fg: 'warning' },
  danger: { bg: 'accentSoft', fg: 'accent' },
  info: { bg: 'infoSoft', fg: 'info' },
  violet: { bg: 'violetSoft', fg: 'violet' },
};

/** Dashboard soft pill: tinted background, saturated text (text always carries the meaning). */
export function Badge({ label, tone = 'neutral' }: { label: string; tone?: BadgeTone }) {
  const { colors } = useTheme();
  const t = TONES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: colors[t.bg] }]} accessibilityRole="text" accessibilityLabel={label}>
      <AppText variant="caption" color={t.fg} style={styles.label} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: space.sm + 1,
    paddingVertical: space.xxs + 1,
    borderRadius: radius.full,
  },
  label: { fontSize: font.size.tiny + 0.5, fontWeight: font.weight.semibold, letterSpacing: 0 },
});
