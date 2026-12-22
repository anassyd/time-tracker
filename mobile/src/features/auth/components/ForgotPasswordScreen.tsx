import { forgotPasswordSchema } from '@time-tracker/shared';
import { router } from 'expo-router';
import { useState } from 'react';

import { Banner, Button, Link, TextField, useErrorMessage } from '@/components/ui';
import { useT } from '@/i18n';

import { useForgotPassword } from '../api/auth.api';
import { useFormErrors } from '../hooks/useFormErrors';
import { AuthLayout } from './AuthLayout';

export function ForgotPasswordScreen() {
  const t = useT();
  const toMessage = useErrorMessage();
  const forgot = useForgotPassword();
  const [email, setEmail] = useState('');
  const { errors, validate, applyServerError } = useFormErrors({ email: 'auth.validation.email' });

  const submit = (): void => {
    const input = validate(forgotPasswordSchema, { email });
    if (!input) return;
    forgot.mutate(input, { onError: (error) => applyServerError(error) });
  };

  return (
    <AuthLayout
      title={t('auth.forgot.title')}
      subtitle={t('auth.forgot.subtitle')}
      footer={<Link label={t('auth.forgot.back')} onPress={() => router.back()} />}
    >
      {forgot.isSuccess ? <Banner tone="success" message={t('auth.forgot.success')} /> : null}
      {forgot.error ? <Banner tone="error" message={toMessage(forgot.error)} /> : null}
      <TextField
        label={t('auth.email')}
        placeholder={t('auth.emailPlaceholder')}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={submit}
        error={errors.email ? t(errors.email) : undefined}
      />
      <Button label={t('auth.forgot.submit')} onPress={submit} isLoading={forgot.isPending} />
    </AuthLayout>
  );
}
