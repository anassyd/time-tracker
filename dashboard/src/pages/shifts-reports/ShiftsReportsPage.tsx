import { useSearchParams } from 'react-router';
import { CalendarDays, ChartColumn } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider';
import { cn } from '../../lib/cn';
import { PageHeader } from '../../components/layout/AppLayout';
import { ShiftPlanner } from './ShiftPlanner';
import { ReportsPanel } from './ReportsPanel';

type Tab = 'planner' | 'reports';

export function ShiftsReportsPage(): React.JSX.Element {
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'reports' ? 'reports' : 'planner';

  const tabs: ReadonlyArray<{ id: Tab; label: string; icon: React.JSX.Element }> = [
    { id: 'planner', label: t('shifts.tab.planner'), icon: <CalendarDays className="size-4" aria-hidden="true" /> },
    { id: 'reports', label: t('shifts.tab.reports'), icon: <ChartColumn className="size-4" aria-hidden="true" /> },
  ];

  return (
    <>
      <PageHeader title={t('shifts.title')} subtitle={t('shifts.subtitle')} />
      <div role="tablist" className="glass mb-4 inline-flex gap-1 rounded-xl p-1">
        {tabs.map(({ id, label, icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setParams(id === 'planner' ? {} : { tab: id }, { replace: true })}
            className={cn(
              'inline-flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-blue-500/40',
              tab === id
                ? 'bg-white/80 text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,.06),0_4px_12px_rgba(59,91,219,.08)] dark:bg-white/10 dark:text-white [&>svg]:text-blue-600 dark:[&>svg]:text-blue-400'
                : 'text-slate-600 hover:bg-white/40 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white',
            )}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel">{tab === 'planner' ? <ShiftPlanner /> : <ReportsPanel />}</div>
    </>
  );
}
