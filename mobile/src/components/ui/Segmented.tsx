import { Pressable, StyleSheet, View } from 'react-native';

import { radius, shadows, sizes, space, useTheme } from '@/theme';

import { AppText } from './AppText';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedProps<T extends string> {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
}

/** Glass pill track with a white active pill (dashboard sidebar active item). */
export function Segmented<T extends string>({ options, value, onChange, accessibilityLabel }: SegmentedProps<T>) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.track, { backgroundColor: colors.glassSubtle, borderColor: colors.glassBorder }]}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
    >
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: isSelected }}
            style={[styles.segment, isSelected && [styles.selected, { backgroundColor: colors.glassStrong }]]}
          >
            <AppText variant="small" color={isSelected ? 'text' : 'textMuted'} style={styles.label}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', borderRadius: radius.full, borderWidth: 1, padding: space.xs },
  segment: {
    flex: 1,
    minHeight: sizes.touch - 8,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  selected: { boxShadow: shadows.pill },
  label: { textAlign: 'center' },
});
