import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { type ColorTokens, font, gradients, radius, shadows, sizes, space, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'success';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  isLoading?: boolean;
  isDisabled?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

interface VariantColors {
  background: keyof ColorTokens | null;
  foreground: keyof ColorTokens;
  border: keyof ColorTokens | null;
}

// primary = blue gradient (dashboard "View all"); others are soft glass / soft tinted pills.
const VARIANTS: Readonly<Record<ButtonVariant, VariantColors>> = {
  primary: { background: null, foreground: 'textOnPrimary', border: null },
  danger: { background: 'accentSoft', foreground: 'accent', border: null },
  success: { background: 'successSoft', foreground: 'success', border: null },
  secondary: { background: 'glassStrong', foreground: 'text', border: 'glassBorder' },
  ghost: { background: null, foreground: 'primary', border: null },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  isLoading = false,
  isDisabled = false,
  accessibilityHint,
  style,
}: ButtonProps) {
  const { colors } = useTheme();
  const v = VARIANTS[variant];
  const isInactive = isDisabled || isLoading;
  const isPrimary = variant === 'primary';

  return (
    <Pressable
      onPress={onPress}
      disabled={isInactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isInactive, busy: isLoading }}
      style={({ pressed }) => [
        styles.base,
        isPrimary && styles.primaryShadow,
        {
          backgroundColor: v.background ? colors[v.background] : 'transparent',
          borderColor: v.border ? colors[v.border] : 'transparent',
          opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      {isPrimary ? (
        <LinearGradient
          colors={gradients.primary.colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, styles.gradient]}
          pointerEvents="none"
        />
      ) : null}
      <View style={styles.content}>
        {isLoading ? (
          <ActivityIndicator color={colors[v.foreground]} />
        ) : (
          <>
            {icon ? <Icon name={icon} size={sizes.iconSm + 2} color={v.foreground} /> : null}
            <AppText variant="bodyStrong" color={v.foreground} style={styles.label}>
              {label}
            </AppText>
          </>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: sizes.touch,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: space.xl,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  primaryShadow: { boxShadow: shadows.primary },
  gradient: { borderRadius: radius.md },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  label: { textAlign: 'center', fontSize: font.size.body },
});
