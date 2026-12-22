import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { z } from 'zod';
import { emailSchema } from '@time-tracker/shared';
import { supabase } from '../../lib/supabase';
import { isAdminToken } from '../../lib/jwt';
import { useAuth } from '../../auth/AuthProvider';
import { useI18n } from '../../i18n/I18nProvider';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Input';
import { FullPageSpinner } from '../../components/ui/Spinner';
import { AuthShell, FormAlert } from '../AuthShell';

const fromStateSchema = z.object({ from: z.string().startsWith('/') });

export function LoginPage(): React.JSX.Element {
  const { t } = useI18n();
  const { session, isAdmin, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(() => {
    if (params.get('forbidden')) return t('login.notAdmin');
    if (params.get('expired')) return t('login.expired');
    return null;
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fromState = fromStateSchema.safeParse(location.state);
  const target = fromState.success ? fromState.data.from : '/';

  if (isLoading) return <FullPageSpinner />;
  if (session && isAdmin && !isSubmitting) return <Navigate to={target} replace />;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const parsedEmail = emailSchema.safeParse(email);
    const errors: { email?: string; password?: string } = {};
    if (!parsedEmail.success) errors.email = t('login.emailInvalid');
    if (!password) errors.password = t('login.passwordRequired');
    setFieldErrors(errors);
    if (!parsedEmail.success || !password) return;

    setIsSubmitting(true);
    setFormError(null);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: parsedEmail.data, password });
      if (error || !data.session) {
        const message = error?.status === 400 || error?.status === 401 || !error ? t('login.invalid') : error.message;
        setFormError(message);
        toast.error(message);
        return;
      }
      if (!isAdminToken(data.session.access_token)) {
        await supabase.auth.signOut();
        setFormError(t('login.notAdmin'));
        toast.error(t('login.notAdmin'));
        return;
      }
      const meta: unknown = data.session.user.user_metadata;
      const nameResult = z.object({ name: z.string().min(1) }).safeParse(meta);
      toast.success(t('login.welcome', { name: nameResult.success ? nameResult.data.name : (data.session.user.email ?? '') }));
      await navigate(target, { replace: true });
    } catch (error: unknown) {
      const message = error instanceof Error && error.message ? error.message : t('error.network');
      setFormError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell title={t('login.title')} subtitle={t('login.subtitle')}>
      {formError ? <FormAlert message={formError} /> : null}
      <form noValidate onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
        <InputField
          label={t('login.email')}
          type="email"
          autoComplete="email"
          dir="ltr"
          value={email}
          error={fieldErrors.email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="admin@demo.local"
        />
        <InputField
          label={t('login.password')}
          type="password"
          autoComplete="current-password"
          dir="ltr"
          value={password}
          error={fieldErrors.password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          {isSubmitting ? t('login.submitting') : t('login.submit')}
        </Button>
      </form>
    </AuthShell>
  );
}
