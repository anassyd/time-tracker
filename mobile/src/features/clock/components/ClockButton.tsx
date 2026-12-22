import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { AppText, Glass, Icon } from '@/components/ui';
import { gradients, motion, radius, shadows, sizes, space, useTheme } from '@/theme';

interface ClockButtonProps {
  isClockedIn: boolean;
  isOnBreak: boolean;
  isPending: boolean;
  label: string;
  hint: string;
  onPress: () => void;
}

/** Hero clock button: glass ring around a gradient disc (blue → indigo / rose → violet / amber on break). */
export function ClockButton({ isClockedIn, isOnBreak, isPending, label, hint, onPress }: ClockButtonProps) {
  const { colors } = useTheme();
  const isReducedMotion = useReducedMotion();
  const pulse = useSharedValue(0);
  const gradient = isOnBreak ? gradients.onBreak : isClockedIn ? gradients.clockOut : gradients.clockIn;
  const glow = gradient.colors[0];
  const outer = sizes.clockButton + sizes.clockRing * 2;

  useEffect(() => {
    if (!isClockedIn || isReducedMotion) {
      pulse.value = 0;
      return;
    }
    pulse.value = withRepeat(withTiming(1, { duration: motion.pulse * 1.5, easing: Easing.out(Easing.ease) }), -1, false);
  }, [isClockedIn, isReducedMotion, pulse]);

  const ring = useAnimatedStyle(() => ({
    opacity: 0.3 * (1 - pulse.value),
    transform: [{ scale: 1 + pulse.value * 0.14 }],
  }));

  return (
    <View style={[styles.wrap, { width: outer + space.xxxl, height: outer + space.xxxl }]}>
      <Animated.View style={[styles.abs, { width: outer, height: outer, backgroundColor: glow }, ring]} />
      <Glass rounded={radius.full} containerStyle={styles.abs} style={[styles.center, { width: outer, height: outer }]}>
        <Pressable
          onPress={onPress}
          disabled={isPending}
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityHint={hint}
          accessibilityState={{ busy: isPending, disabled: isPending }}
          style={({ pressed }) => [
            styles.button,
            { boxShadow: shadows.clock(`${glow}66`), transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}
        >
          <LinearGradient colors={gradient.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.round]} />
          {isPending ? (
            <ActivityIndicator size="large" color={colors.textOnPrimary} />
          ) : (
            <>
              <Icon name={isClockedIn ? 'stop' : 'play'} size={34} color="textOnPrimary" />
              <AppText variant="subheading" color="textOnPrimary" style={styles.label}>
                {label}
              </AppText>
            </>
          )}
        </Pressable>
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  abs: { position: 'absolute', borderRadius: radius.full },
  center: { alignItems: 'center', justifyContent: 'center' },
  round: { borderRadius: radius.full },
  button: {
    width: sizes.clockButton,
    height: sizes.clockButton,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    overflow: 'hidden',
  },
  label: { textAlign: 'center', paddingHorizontal: space.lg },
});
