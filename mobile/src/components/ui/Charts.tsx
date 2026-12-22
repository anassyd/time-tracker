import { StyleSheet, View } from 'react-native';

import { chartColors, radius, sizes, useTheme } from '@/theme';

import { AppText } from './AppText';

const TICKS = 36;

interface ProgressRingProps {
  /** 0..1 */
  progress: number;
  size?: number;
  label: string;
  accessibilityLabel: string;
}

/**
 * Donut-style progress ring without SVG: a circle of ticks, filled ticks take the
 * dashboard donut palette in bands (blue, green, yellow, orange, pink, violet).
 */
export function ProgressRing({ progress, size = sizes.ring, label, accessibilityLabel }: ProgressRingProps) {
  const { colors } = useTheme();
  const clamped = Math.max(0, Math.min(1, progress));
  const filled = Math.round(clamped * TICKS);
  const tickW = Math.max(3, Math.round(size * 0.06));
  const tickH = Math.max(6, Math.round(size * 0.16));
  const r = size / 2 - tickH / 2;

  return (
    <View
      style={{ width: size, height: size }}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      {Array.from({ length: TICKS }, (_, i) => {
        const angle = (360 / TICKS) * i;
        const band = Math.floor((i / TICKS) * chartColors.donut.length);
        const color = i < filled ? (chartColors.donut[band] ?? chartColors.blue) : colors.divider;
        return (
          <View
            key={i}
            style={[
              styles.tick,
              {
                width: tickW,
                height: tickH,
                top: (size - tickH) / 2,
                start: (size - tickW) / 2,
                backgroundColor: color,
                transform: [{ rotate: `${angle}deg` }, { translateY: -r }],
              },
            ]}
          />
        );
      })}
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <AppText variant="caption" style={styles.label}>
          {label}
        </AppText>
      </View>
    </View>
  );
}

interface MiniBarsProps {
  /** 0..1 */
  ratio: number;
  color?: string;
  count?: number;
}

/** KPI mini bars (dashboard cards): filled bars rise, the rest are dots. Decorative. */
export function MiniBars({ ratio, color = chartColors.blue, count = 8 }: MiniBarsProps) {
  const { colors } = useTheme();
  const filled = Math.round(Math.max(0, Math.min(1, ratio)) * count);
  return (
    <View style={styles.bars} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: count }, (_, i) => {
        const isFilled = i < filled;
        const height = isFilled ? sizes.miniBarHeight * (0.45 + (0.55 * (i + 1)) / count) : sizes.miniBarWidth;
        return <View key={i} style={[styles.bar, { height, backgroundColor: isFilled ? color : colors.divider }]} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tick: { position: 'absolute', borderRadius: radius.full },
  center: { alignItems: 'center', justifyContent: 'center' },
  label: { textAlign: 'center', fontVariant: ['tabular-nums'] },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: sizes.miniBarHeight },
  bar: { width: sizes.miniBarWidth, borderRadius: radius.full },
});
