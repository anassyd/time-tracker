import { Pressable, StyleSheet } from 'react-native';

import { sizes } from '@/theme';

import { AppText } from './AppText';

/** Inline text button (navigation links on the auth screens). */
export function Link({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" accessibilityLabel={label} hitSlop={8} style={styles.link}>
      <AppText variant="bodyStrong" color="primary" style={styles.text}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: sizes.touch - 4, justifyContent: 'center' },
  text: { textAlign: 'center' },
});
