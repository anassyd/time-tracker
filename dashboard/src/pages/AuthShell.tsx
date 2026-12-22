import type { ReactNode } from 'react';
import { Languages } from 'lucide-react';
import { useI18n } from '../i18n/I18nProvider';
import { LogoMark } from '../components/ui/LogoMark';
import { GlassIconButton } from '../components/ui/GlassIconButton';

/** Public pages (login, reset password): a framed glass card on the reference background. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }): React.JSX.Element {
  const { t, language, setLanguage } = useI18n();
  return (
    <div className="surface-bg flex min-h-dvh flex-col">
      <div className="flex justify-end p-4">
        <GlassIconButton aria-label={t('header.languageLabel')} onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}>
          <Languages className="size-4" aria-hidden="true" />
        </GlassIconButton>
      </div>
      <div className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center justify-center gap-2.5">
            <LogoMark className="size-10" />
            <div className="leading-tight">
              <p className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">{t('app.name')}</p>
              <p className="text-[10px] font-medium tracking-[0.14em] text-slate-600 uppercase dark:text-slate-400">
                {t('app.adminConsole')}
              </p>
            </div>
          </div>
          <div className="glass rounded-2xl p-8">
            <h1 className="text-xl font-semibold text-slate-900 dark:text-white">{title}</h1>
            <p className="mt-1 mb-6 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export function FormAlert({ message, tone = 'error' }: { message: string; tone?: 'error' | 'success' }): React.JSX.Element {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={
        tone === 'error'
          ? 'mb-4 rounded-lg border border-rose-200 bg-rose-50/80 px-3 py-2 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
          : 'mb-4 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-sm text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
      }
    >
      {message}
    </div>
  );
}
