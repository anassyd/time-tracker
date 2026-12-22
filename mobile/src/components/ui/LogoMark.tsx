import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { chartColors, gradients, radius, sizes, useTheme } from '@/theme';

/** The dashboard LogoMark (gradient clock ring with a "T" and a blue dot), drawn with plain views. */
export function LogoMark({ size = sizes.logo }: { size?: number }) {
  const { colors } = useTheme();
  const stroke = Math.round(size * 0.125);
  const inner = size - stroke * 2;
  const barW = Math.round(size * 0.4);
  const barH = Math.round(size * 0.11);
  const stemH = Math.round(size * 0.34);
  const dot = Math.round(size * 0.16);

  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <LinearGradient
        colors={gradients.logo.colors}
        locations={gradients.logo.locations}
        start={{ x: 0, y: 1 }}
        end={{ x: 1, y: 0 }}
        style={[styles.round, { width: size, height: size }]}
      />
      <View style={[styles.round, styles.abs, { width: inner, height: inner, top: stroke, start: stroke, backgroundColor: colors.logoInner }]} />
      <LinearGradient
        colors={gradients.logo.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.abs, { width: barW, height: barH, borderRadius: barH, top: size * 0.3, start: (size - barW) / 2 }]}
      />
      <LinearGradient
        colors={gradients.logo.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.abs, { width: barH, height: stemH, borderRadius: barH, top: size * 0.3, start: (size - barH) / 2 }]}
      />
      <View style={[styles.round, styles.abs, { width: dot, height: dot, top: size * 0.62, start: size * 0.66, backgroundColor: chartColors.logoDot }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  round: { borderRadius: radius.full },
  abs: { position: 'absolute' },
});
