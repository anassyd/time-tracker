import { useState } from 'react';
import { ActivityIndicator, Alert, I18nManager, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  Banner,
  Button,
  Card,
  ErrorState,
  Icon,
  IconButton,
  type IconName,
  Screen,
  ScreenHeader,
  Segmented,
  Skeleton,
} from '@/components/ui';
import { useMe } from '@/features/auth/api/auth.api';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { type Language, type ThemePreference, usePreferencesStore } from '@/features/settings/store/preferences.store';
import { useLocale, useT } from '@/i18n';
import { formatHours } from '@/lib/time';
import { radius, sizes, space, useTheme } from '@/theme';

import { useAvatarPicker } from '../hooks/useAvatarPicker';

function InfoRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.infoRow} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={[styles.infoIcon, { backgroundColor: colors.primarySoft }]}>
        <Icon name={icon} size={18} color="primary" />
      </View>
      <View style={styles.flex}>
        <AppText variant="caption" color="textMuted">
          {label}
        </AppText>
        <AppText variant="bodyStrong">{value}</AppText>
      </View>
    </View>
  );
}


export function ProfileScreen() {
  const t = useT();
  const locale = useLocale();
  const { colors, scheme } = useTheme();
  const me = useMe();
  const signOut = useAuthStore((s) => s.signOut);
  const language = usePreferencesStore((s) => s.language);
  const theme = usePreferencesStore((s) => s.theme);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);
  const setTheme = usePreferencesStore((s) => s.setTheme);
  const avatar = useAvatarPicker();
  const [isRefreshing, setIsRefreshing] = useState(false);
  // Native navigators read the direction at launch; the screens themselves flip immediately.
  const needsRestart = I18nManager.isRTL !== (language === 'ar');

  const refresh = async (): Promise<void> => {
    setIsRefreshing(true);
    try {
      await me.refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  const confirmLogout = (): void => {
    Alert.alert(t('profile.logout'), t('profile.logoutConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('profile.logout'), style: 'destructive', onPress: () => void signOut('user') },
    ]);
  };

  const profile = me.data;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void refresh()} tintColor={colors.primary} colors={[colors.primary]} />}
      >
        <ScreenHeader
          title={t('profile.title')}
          trailing={
            <View style={styles.headerActions}>
              <IconButton
                icon="language"
                accessibilityLabel={`${t('profile.language')}: ${t(language === 'ar' ? 'language.en' : 'language.ar')}`}
                onPress={() => void setLanguage(language === 'ar' ? 'en' : 'ar')}
              />
              <IconButton
                icon={scheme === 'dark' ? 'sun' : 'moon'}
                accessibilityLabel={t('profile.toggleTheme')}
                onPress={() => void setTheme(scheme === 'dark' ? 'light' : 'dark')}
              />
            </View>
          }
        />

        {me.isPending ? (
          <Card style={styles.identity}>
            <Skeleton width={sizes.avatar} height={sizes.avatar} rounded={radius.full} />
            <Skeleton width={160} height={20} />
            <Skeleton width={200} />
          </Card>
        ) : !profile ? (
          <ErrorState error={me.error} onRetry={() => void me.refetch()} />
        ) : (
          <>
            <Card style={styles.identity}>
              <Pressable
                onPress={() => void avatar.pick()}
                disabled={avatar.isUploading}
                accessibilityRole="button"
                accessibilityLabel={t('profile.changePhoto')}
                accessibilityState={{ busy: avatar.isUploading }}
                style={styles.avatarWrap}
              >
                <Avatar name={profile.name} imageUrl={profile.avatarUrl} size={sizes.avatar} />
                <View style={[styles.cameraBadge, { backgroundColor: colors.glassStrong, borderColor: colors.glassBorder }]}>
                  {avatar.isUploading ? <ActivityIndicator size="small" color={colors.primary} /> : <Icon name="camera" size={16} color="primary" />}
                </View>
              </Pressable>
              <AppText variant="heading" style={styles.center}>
                {profile.name}
              </AppText>
              <AppText variant="small" color="primary" style={styles.center}>
                {avatar.isUploading ? t('profile.uploading') : t('profile.changePhoto')}
              </AppText>
            </Card>

            <Card style={styles.group}>
              <InfoRow icon="mail" label={t('profile.email')} value={profile.email} />
              <InfoRow icon="badge" label={t('profile.role')} value={t(profile.role === 'admin' ? 'profile.role.admin' : 'profile.role.employee')} />
              <InfoRow icon="target" label={t('profile.weeklyTarget')} value={formatHours(profile.weeklyTargetHours, locale, t)} />
            </Card>
          </>
        )}

        <AppText variant="bodyStrong" color="textMuted" accessibilityRole="header" style={styles.sectionTitle}>
          {t('profile.preferences')}
        </AppText>
        <Card style={styles.group}>
          <View style={styles.pref}>
            <View style={styles.prefLabel}>
              <Icon name="language" size={18} color="textMuted" />
              <AppText variant="bodyStrong">{t('profile.language')}</AppText>
            </View>
            <Segmented<Language>
              accessibilityLabel={t('profile.language')}
              value={language}
              onChange={(value) => void setLanguage(value)}
              options={[
                { value: 'en', label: t('language.en') },
                { value: 'ar', label: t('language.ar') },
              ]}
            />
            {needsRestart ? <Banner tone="info" message={t('profile.languageRestart')} /> : null}
          </View>
          <View style={styles.pref}>
            <View style={styles.prefLabel}>
              <Icon name="theme" size={18} color="textMuted" />
              <AppText variant="bodyStrong">{t('profile.theme')}</AppText>
            </View>
            <Segmented<ThemePreference>
              accessibilityLabel={t('profile.theme')}
              value={theme}
              onChange={(value) => void setTheme(value)}
              options={[
                { value: 'system', label: t('profile.theme.system') },
                { value: 'light', label: t('profile.theme.light') },
                { value: 'dark', label: t('profile.theme.dark') },
              ]}
            />
          </View>
        </Card>

        <Button label={t('profile.logout')} icon="logout" variant="danger" onPress={confirmLogout} style={styles.logout} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.xl, paddingBottom: space.huge, gap: space.lg },
  flex: { flex: 1, gap: space.xxs },
  center: { textAlign: 'center' },
  identity: { alignItems: 'center', gap: space.sm, paddingVertical: space.xxl },
  avatarWrap: { marginBottom: space.sm },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    end: 0,
    width: 34,
    height: 34,
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  group: { gap: space.lg },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  infoIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { marginTop: space.sm },
  pref: { gap: space.md },
  prefLabel: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  logout: { marginTop: space.sm },
  headerActions: { flexDirection: 'row', gap: space.sm },
});
