import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { radius, sizes, useTheme } from '@/theme';

import { Glass } from './Card';
import { Icon, type IconName } from './Icon';

interface IconButtonProps {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  isBusy?: boolean;
}

/** Square glass icon button (dashboard header actions). */
export function IconButton({ icon, accessibilityLabel, onPress, isBusy = false }: IconButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={isBusy}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ busy: isBusy, disabled: isBusy }}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      <Glass rounded={radius.md} style={styles.box}>
        {isBusy ? <ActivityIndicator size="small" color={colors.textMuted} /> : <Icon name={icon} size={sizes.iconSm + 2} color="textMuted" />}
      </Glass>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { width: sizes.iconButton, height: sizes.iconButton, alignItems: 'center', justifyContent: 'center' },
});
