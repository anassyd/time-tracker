import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, type ErrorBoundaryProps, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, GradientBackground, Icon, ToastHost } from '@/components/ui';
import { useSessionWatcher } from '@/features/auth/hooks/useSessionWatcher';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { usePreferencesStore } from '@/features/settings/store/preferences.store';
import { useDirection, useT } from '@/i18n';
import { queryClient } from '@/lib/query-client';
import { space, useTheme } from '@/theme';

void SplashScreen.preventAutoHideAsync(); // fire-and-forget: keep the splash until the session is restored

export default function RootLayout() {
  const status = useAuthStore((s) => s.status);
  const bootstrap = useAuthStore((s) => s.bootstrap);
  const isHydrated = usePreferencesStore((s) => s.isHydrated);
  const hydrate = usePreferencesStore((s) => s.hydrate);
  const { scheme, colors } = useTheme();
  const isReady = isHydrated && status !== 'loading';

  useSessionWatcher();

  useEffect(() => {
    void Promise.all([hydrate(), bootstrap()]); // both handle their own errors
  }, [hydrate, bootstrap]);

  useEffect(() => {
    if (isReady) void SplashScreen.hideAsync();
  }, [isReady]);

  if (!isReady) return null;

  const navTheme = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const isSignedIn = status === 'authenticated';

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        value={{ ...navTheme, colors: { ...navTheme.colors, background: colors.background, card: colors.tabBar, primary: colors.primary, text: colors.text, border: colors.glassBorder } }}
      >
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
          <Stack.Protected guard={isSignedIn}>
            <Stack.Screen name="(app)" />
          </Stack.Protected>
          <Stack.Protected guard={!isSignedIn}>
            <Stack.Screen name="(auth)" />
          </Stack.Protected>
        </Stack>
        <ToastHost />
      </ThemeProvider>
    </QueryClientProvider>
  );
}

/** Root error boundary (Expo Router): a crash in any screen lands here with a retry. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const t = useT();
  const { colors } = useTheme();
  const { direction } = useDirection();
  return (
    <View style={[styles.boundary, { backgroundColor: colors.background, direction }]}>
      <GradientBackground />
      <Icon name="error" size={40} color="accent" />
      <AppText variant="heading" style={styles.center}>
        {t('common.errorTitle')}
      </AppText>
      <AppText color="textMuted" style={styles.center}>
        {t('common.unexpected')}
      </AppText>
      <Button label={t('common.retry')} onPress={() => void retry()} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  boundary: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xxl, gap: space.md },
  center: { textAlign: 'center' },
  button: { alignSelf: 'stretch', marginTop: space.md },
});
