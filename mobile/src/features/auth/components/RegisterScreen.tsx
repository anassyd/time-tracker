import { registerSchema } from '@time-tracker/shared';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, type TextInputInstance, View } from 'react-native';

import { AppText, Banner, Button, Link, TextField, useErrorMessage } from '@/components/ui';
import { useT } from '@/i18n';
import { isApiError } from '@/lib/api/errors';
import { space } from '@/theme';

import { useRegister } from '../api/auth.api';
import { useFormErrors } from '../hooks/useFormErrors';
import { AuthLayout } from './AuthLayout';

export function RegisterScreen() {
  const t = useT();
  const toMessage = useErrorMessage();
  const registerMutation = useRegister();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const { errors, validate, applyServerError } = useFormErrors({
    name: 'auth.validation.name',
    email: 'auth.validation.email',
    password: 'auth.validation.password',
  });

  const submit = (): void => {
    const input = validate(registerSchema, { name, email, password });
    if (!input) return;
    registerMutation.mutate(input, { onError: (error) => applyServerError(error) });
  };

  const { error, data } = registerMutation;
  const formError = error
    ? isApiError(error) && error.statusCode === 409
      ? t('auth.register.emailTaken')
      : toMessage(error)
    : null;
  // When email confirmation is on, the API returns no session: show the confirmation hint.
  const needsConfirmation = data !== undefined && data.session === null;

  return (
    <AuthLayout
      title={t('auth.register.title')}
      subtitle={t('auth.register.subtitle')}
      footer={
        <View style={styles.row}>
          <AppText color="textMuted">{t('auth.register.haveAccount')}</AppText>
          <Link label={t('auth.register.toLogin')} onPress={() => router.back()} />
        </View>
      }
    >
      {formError ? <Banner tone="error" message={formError} /> : null}
      {needsConfirmation ? <Banner tone="success" message={t('auth.register.checkEmail')} /> : null}
      <TextField
        label={t('auth.name')}
        placeholder={t('auth.namePlaceholder')}
        value={name}
        onChangeText={setName}
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        onSubmitEditing={() => emailRef.current?.focus()}
        error={errors.name ? t(errors.name) : undefined}
      />
      <TextField
        ref={emailRef}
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
        placeholder={t('auth.passwordPlaceholder')}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={submit}
        error={errors.password ? t(errors.password) : undefined}
      />
      <Button label={t('auth.register.submit')} onPress={submit} isLoading={registerMutation.isPending} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexWrap: 'wrap', justifyContent: 'center' },
});
