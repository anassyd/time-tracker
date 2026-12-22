import { loginSchema } from '@time-tracker/shared';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, type TextInputInstance, View } from 'react-native';

import { AppText, Banner, Button, Link, TextField, useErrorMessage } from '@/components/ui';
import { useT } from '@/i18n';
import { isApiError } from '@/lib/api/errors';
import { space } from '@/theme';

import { useLogin } from '../api/auth.api';
import { useFormErrors } from '../hooks/useFormErrors';
import { useAuthStore } from '../store/auth.store';
import { AuthLayout } from './AuthLayout';

export function LoginScreen() {
  const t = useT();
  const toMessage = useErrorMessage();
  const login = useLogin();
  const wasExpired = useAuthStore((s) => s.lastSignOutReason === 'expired');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const passwordRef = useRef<TextInputInstance>(null);
  const { errors, validate, applyServerError } = useFormErrors({
    email: 'auth.validation.email',
    password: 'auth.validation.passwordRequired',
  });

  const submit = (): void => {
    const input = validate(loginSchema, { email, password });
    if (!input) return;
    login.mutate(input, { onError: (error) => applyServerError(error) });
  };

  const formError = login.error
    ? isApiError(login.error) && login.error.statusCode === 401
      ? t('auth.login.invalid')
      : toMessage(login.error)
    : null;

  return (
    <AuthLayout
      title={t('auth.login.title')}
      subtitle={t('auth.login.subtitle')}
      footer={
        <View style={styles.row}>
          <AppText color="textMuted">{t('auth.login.noAccount')}</AppText>
          <Link label={t('auth.login.toRegister')} onPress={() => router.push('/register')} />
        </View>
      }
    >
      {wasExpired && !login.isPending && !formError ? <Banner tone="info" message={t('common.sessionExpired')} /> : null}
      {formError ? <Banner tone="error" message={formError} /> : null}
      <TextField
        label={t('auth.email')}
        placeholder={t('auth.emailPlaceholder')}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        error={errors.email ? t(errors.email) : undefined}
      />
      <TextField
        ref={passwordRef}
        label={t('auth.password')}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
        error={errors.password ? t(errors.password) : undefined}
      />
      <View style={styles.forgot}>
        <Link label={t('auth.login.forgot')} onPress={() => router.push('/forgot-password')} />
      </View>
      <Button label={t('auth.login.submit')} onPress={submit} isLoading={login.isPending} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexWrap: 'wrap', justifyContent: 'center' },
  forgot: { alignItems: 'flex-end', marginTop: -space.sm },
});
