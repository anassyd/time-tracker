import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { useDirection } from '@/i18n';
import { type ColorTokens, font, useTheme } from '@/theme';

export type TextVariant = 'display' | 'title' | 'heading' | 'subheading' | 'body' | 'bodyStrong' | 'small' | 'caption' | 'mono';

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: keyof ColorTokens;
  children?: ReactNode;
  style?: StyleProp<TextStyle>;
}

/** Themed text: variant typography, token colors and reading-direction alignment. */
export function AppText({ variant = 'body', color = 'text', style, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  const { textAlign } = useDirection();
  return <Text {...rest} style={[styles[variant], { color: colors[color], textAlign }, style]} />;
}

const styles = StyleSheet.create({
  display: { fontSize: font.size.display, fontWeight: font.weight.semibold, fontVariant: ['tabular-nums'], letterSpacing: -0.5 },
  title: { fontSize: font.size.xl, fontWeight: font.weight.semibold, letterSpacing: -0.3 },
  heading: { fontSize: font.size.lg, fontWeight: font.weight.semibold },
  subheading: { fontSize: font.size.md, fontWeight: font.weight.semibold },
  body: { fontSize: font.size.body, fontWeight: font.weight.regular, lineHeight: 22 },
  bodyStrong: { fontSize: font.size.body, fontWeight: font.weight.semibold },
  small: { fontSize: font.size.small, fontWeight: font.weight.medium },
  caption: { fontSize: font.size.caption, fontWeight: font.weight.medium, letterSpacing: 0.2 },
  mono: { fontSize: font.size.lg, fontWeight: font.weight.bold, fontVariant: ['tabular-nums'] },
});
