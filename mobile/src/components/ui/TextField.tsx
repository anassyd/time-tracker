import { forwardRef, useState } from 'react';
import { StyleSheet, TextInput, type TextInputInstance, type TextInputProps, View } from 'react-native';

import { useDirection } from '@/i18n';
import { font, radius, shadows, sizes, space, useTheme } from '@/theme';

import { AppText } from './AppText';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string;
}

/** Glass input: white 85% fill, white border, blue focus ring (dashboard Input). */
export const TextField = forwardRef<TextInputInstance, TextFieldProps>(function TextField({ label, error, onFocus, onBlur, ...rest }, ref) {
  const { colors } = useTheme();
  const { textAlign } = useDirection();
  const [isFocused, setIsFocused] = useState(false);
  const borderColor = error ? colors.accent : isFocused ? colors.primary : colors.glassBorder;

  return (
    <View style={styles.wrapper}>
      <AppText variant="small" color="textMuted">
        {label}
      </AppText>
      <TextInput
        ref={ref}
        {...rest}
        accessibilityLabel={label}
        accessibilityHint={error}
        placeholderTextColor={colors.textSubtle}
        selectionColor={colors.primary}
        onFocus={(e) => {
          setIsFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setIsFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          { borderColor, color: colors.text, backgroundColor: colors.fieldFill, textAlign },
          isFocused && { boxShadow: shadows.focus(error ? colors.accentSoft : colors.focusRing) },
        ]}
      />
      {error ? (
        <AppText variant="caption" color="accent" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: { gap: space.xs + 2 },
  input: {
    minHeight: sizes.touch,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    fontSize: font.size.body,
  },
});
