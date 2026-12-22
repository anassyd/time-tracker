import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { passwordSchema } from '@time-tracker/shared';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../auth/AuthProvider';
import { useI18n } from '../../i18n/I18nProvider';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';
import { AuthShell, FormAlert } from '../AuthShell';

/**
 * Public landing page of the Supabase password-recovery link. supabase-js reads the session from the
 * URL (detectSessionInUrl) and emits PASSWORD_RECOVERY; works for employees as well as admins.
 */
export function ResetPasswordPage(): React.JSX.Element {
  const { t } = useI18n();
  const { session, isLoading } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isDone, setIsDone] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasWaited, setHasWaited] = useState(false);

  // The hash is exchanged asynchronously; give it a moment before declaring the link invalid.
  useEffect(() => {
    const id = window.setTimeout(() => setHasWaited(true), 1500);
    return () => window.clearTimeout(id);
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const next: { password?: string; confirm?: string } = {};
    if (!passwordSchema.safeParse(password).success) next.password = t('reset.tooShort');
    if (password !== confirm) next.confirm = t('reset.mismatch');
    setErrors(next);
    if (next.password || next.confirm) return;

    setIsSubmitting(true);
    setFormError(null);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setFormError(error.message);
        toast.error(error.message);
        return;
      }
      setIsDone(true);
      toast.success(t('reset.success'));
      await supabase.auth.signOut();
    } catch (error: unknown) {
      const message = error instanceof Error && error.message ? error.message : t('error.network');
      setFormError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderBody = (): React.JSX.Element => {
    if (isDone) {
      return (
        <>
          <FormAlert tone="success" message={t('reset.success')} />
          <Link to="/login" className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
            {t('reset.backToLogin')}
          </Link>
        </>
      );
    }
    if (!session) {
      if (isLoading || !hasWaited) {
        return (
          <p className="flex items-center gap-2 text-sm text-slate-500" role="status">
            <Spinner /> {t('reset.waiting')}
          </p>
        );
      }
      return <FormAlert message={t('reset.noSession')} />;
    }
    return (
      <>
        {formError ? <FormAlert message={formError} /> : null}
        <form noValidate onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <InputField
            label={t('reset.password')}
            type="password"
            autoComplete="new-password"
            dir="ltr"
            value={password}
            error={errors.password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <InputField
            label={t('reset.confirm')}
            type="password"
            autoComplete="new-password"
            dir="ltr"
            value={confirm}
            error={errors.confirm}
            onChange={(event) => setConfirm(event.target.value)}
          />
          <Button type="submit" className="w-full" isLoading={isSubmitting}>
            {t('reset.submit')}
          </Button>
        </form>
      </>
    );
  };

  return (
    <AuthShell title={t('reset.title')} subtitle={t('reset.subtitle')}>
      {renderBody()}
    </AuthShell>
  );
}
