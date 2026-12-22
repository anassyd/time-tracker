import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider';
import { Button } from './Button';

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }): React.JSX.Element {
  const { t, errorMessage } = useI18n();
  return (
    <div role="alert" className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
        <AlertTriangle className="size-6" aria-hidden="true" />
      </div>
      <div>
        <p className="font-medium text-slate-900 dark:text-white">{t('error.loadTitle')}</p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{errorMessage(error)}</p>
      </div>
      {onRetry ? (
        <Button variant="secondary" size="sm" icon={<RefreshCw className="size-4" aria-hidden="true" />} onClick={onRetry}>
          {t('common.retry')}
        </Button>
      ) : null}
    </div>
  );
}
