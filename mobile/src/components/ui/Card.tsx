import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Platform, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { blur, radius, shadows, space, useReduceTransparency, useTheme } from '@/theme';

interface GlassProps {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Outer style (margins, sizing, flex) — shadow lives here, content padding in `style`. */
  containerStyle?: StyleProp<ViewStyle>;
  rounded?: number;
  intensity?: number;
  strong?: boolean;
}

/**
 * Frosted glass surface (dashboard `.glass`): blur (iOS) + white gradient fill + 1px white border + soft shadow.
 * Android draws the translucent fill only (the native blur needs a BlurTargetView). Reduced transparency → solid.
 */
export function Glass({ children, style, containerStyle, rounded = radius.card, intensity = blur.card, strong = false }: GlassProps) {
  const { colors, scene } = useTheme();
  const isSolid = useReduceTransparency();
  const shadow = shadows.card(scene.shadowOpacity);

  return (
    <View style={[{ borderRadius: rounded, boxShadow: shadow }, containerStyle]}>
      <View
        style={[
          styles.inner,
          { borderRadius: rounded, borderColor: colors.glassBorder, backgroundColor: isSolid ? colors.glassSolid : 'transparent' },
          style,
        ]}
      >
        {isSolid ? null : (
          <>
            {Platform.OS === 'ios' ? <BlurView intensity={intensity} tint={scene.blurTint} style={StyleSheet.absoluteFill} /> : null}
            <LinearGradient
              colors={strong ? [colors.glassStrong, colors.glassStrong] : [colors.glassFillStart, colors.glassFillEnd]}
              start={{ x: 0.2, y: 0 }}
              end={{ x: 0.8, y: 1 }}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
          </>
        )}
        {children}
      </View>
    </View>
  );
}

interface CardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
}

/** Glass card with the default padding. */
export function Card({ children, style, containerStyle }: CardProps) {
  return (
    <Glass style={[styles.card, style]} containerStyle={containerStyle}>
      {children}
    </Glass>
  );
}

/** Card header row like the dashboard ("Needs attention" + trailing). */
export function CardHeader({ children }: { children: ReactNode }) {
  return <View style={styles.header}>{children}</View>;
}

const styles = StyleSheet.create({
  inner: { borderWidth: 1, overflow: 'hidden' },
  card: { padding: space.lg + 2 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, marginBottom: space.md },
});
