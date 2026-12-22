import { Pressable, StyleSheet } from 'react-native';

import { AppText, Glass, Icon } from '@/components/ui';
import { usePreferencesStore } from '@/features/settings/store/preferences.store';
import { useT } from '@/i18n';
import { radius, sizes, space } from '@/theme';

/** Compact glass language switch for the signed-out screens. */
export function LanguageToggle() {
  const t = useT();
  const language = usePreferencesStore((s) => s.language);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);
  const next = language === 'ar' ? 'en' : 'ar';
  const label = t(next === 'ar' ? 'language.ar' : 'language.en');

  return (
    <Pressable
      onPress={() => void setLanguage(next)}
      accessibilityRole="button"
      accessibilityLabel={`${t('profile.language')}: ${label}`}
      hitSlop={8}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      <Glass rounded={radius.full} style={styles.pill}>
        <Icon name="language" size={sizes.iconSm} color="textMuted" />
        <AppText variant="small">{label}</AppText>
      </Glass>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    minHeight: 36,
    paddingHorizontal: space.md,
  },
});
