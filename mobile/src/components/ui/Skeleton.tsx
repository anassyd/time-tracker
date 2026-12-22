import { useEffect } from 'react';
import { type DimensionValue, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useT } from '@/i18n';
import { motion, radius, space, useTheme } from '@/theme';

import { Card } from './Card';

interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  rounded?: number;
}

export function Skeleton({ width = '100%', height = 14, rounded = radius.sm }: SkeletonProps) {
  const { colors } = useTheme();
  const isReducedMotion = useReducedMotion();
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (isReducedMotion) return;
    opacity.value = withRepeat(withTiming(0.45, { duration: motion.pulse / 2, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, [isReducedMotion, opacity]);

  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[{ width, height, borderRadius: rounded, backgroundColor: colors.skeleton }, animated]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

/** A generic list-row placeholder card. */
export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <Card style={styles.card}>
      <Skeleton width="45%" height={16} />
      {Array.from({ length: lines - 1 }, (_, i) => (
        <Skeleton key={i} width={i % 2 === 0 ? '80%' : '60%'} />
      ))}
    </Card>
  );
}

export function SkeletonList({ count = 4, lines = 3 }: { count?: number; lines?: number }) {
  const t = useT();
  return (
    <View style={styles.list} accessibilityRole="progressbar" accessibilityLabel={t('common.loading')}>
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={i} lines={lines} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md },
  list: { gap: space.md },
});
