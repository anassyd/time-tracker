import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Card, LogoMark, Screen } from '@/components/ui';
import { useT } from '@/i18n';
import { space } from '@/theme';

import { LanguageToggle } from './LanguageToggle';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** Signed-out shell: dashboard gradient, centred logo + app name, one glass card with the form. */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  const t = useT();
  return (
    <Screen edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.topBar}>
            <LanguageToggle />
          </View>
          <View style={styles.brand}>
            <LogoMark />
            <AppText variant="heading" style={styles.center}>
              {t('app.name')}
            </AppText>
            <AppText variant="small" color="textMuted" style={styles.center}>
              {t('app.tagline')}
            </AppText>
          </View>
          <Card style={styles.form}>
            <View style={styles.heading}>
              <AppText variant="title" accessibilityRole="header">
                {title}
              </AppText>
              <AppText variant="small" color="textMuted">
                {subtitle}
              </AppText>
            </View>
            {children}
          </Card>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, padding: space.xxl, gap: space.xl, justifyContent: 'center' },
  topBar: { flexDirection: 'row', justifyContent: 'flex-end' },
  brand: { alignItems: 'center', gap: space.sm, marginBottom: space.sm },
  center: { textAlign: 'center' },
  heading: { gap: space.xs, marginBottom: space.xs },
  form: { gap: space.lg, padding: space.xxl },
  footer: { alignItems: 'center', gap: space.sm },
});
