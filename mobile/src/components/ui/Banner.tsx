import { StyleSheet, View } from 'react-native';

import { type ColorTokens, radius, sizes, space, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

export type BannerTone = 'error' | 'success' | 'warning' | 'info';

const TONES: Readonly<Record<BannerTone, { bg: keyof ColorTokens; fg: keyof ColorTokens; icon: IconName }>> = {
  error: { bg: 'accentSoft', fg: 'accent', icon: 'error' },
  success: { bg: 'successSoft', fg: 'success', icon: 'check' },
  warning: { bg: 'warningSoft', fg: 'warning', icon: 'warning' },
  info: { bg: 'infoSoft', fg: 'info', icon: 'info' },
};

export function Banner({ message, tone }: { message: string; tone: BannerTone }) {
  const { colors } = useTheme();
  const t = TONES[tone];
  return (
    <View style={[styles.banner, { backgroundColor: colors[t.bg], borderStartColor: colors[t.fg] }]} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Icon name={t.icon} size={18} color={t.fg} />
      <AppText variant="small" color="text" style={styles.text}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, padding: space.md, borderRadius: radius.md, borderStartWidth: sizes.startBar },
  text: { flex: 1, lineHeight: 19 },
});
