import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

/**
 * The dashboard surface (`--surface-bg`), edge to edge: a diagonal base gradient
 * plus the same radial glows (lavender bottom-start, pale blue top-end).
 */
export function GradientBackground() {
  const { scene } = useTheme();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <LinearGradient
        colors={scene.base.colors}
        locations={scene.base.locations}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {scene.glows.map((glow) => (
        <View key={glow} style={[StyleSheet.absoluteFill, { backgroundImage: glow }]} />
      ))}
    </View>
  );
}
