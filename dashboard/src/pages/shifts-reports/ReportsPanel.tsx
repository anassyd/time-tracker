import { useState } from 'react';
import { toast } from 'sonner';
import { Download } from 'lucide-react';
import { reportGroupSchema } from '@time-tracker/shared';
import type { ReportGroup, ReportRow } from '@time-tracker/shared';
import { useI18n } from '../../i18n/I18nProvider';
import { useExportReport, useReportSummary } from '../../features/reports/api';
import type { ReportParams } from '../../features/reports/api';
import { useEmployees } from '../../features/employees/useEmployees';
import { addDays, endOfMonth, startOfMonth, startOfWeek, todayDate } from '../../lib/time';
import { cn } from '../../lib/cn';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { InputField, SelectField } from '../../components/ui/Input';
import { Table, Td, Th, Tr } from '../../components/ui/Table';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/ErrorState';
import { EmptyState } from '../../components/ui/EmptyState';

type RangePreset = 'thisWeek' | 'lastWeek' | 'thisMonth' | 'custom';
const PRESETS: readonly RangePreset[] = ['thisWeek', 'lastWeek', 'thisMonth', 'custom'];

function presetRange(preset: Exclude<RangePreset, 'custom'>, today: string): { from: string; to: string } {
  switch (preset) {
    case 'thisWeek': {
      const from = startOfWeek(today);
      return { from, to: addDays(from, 6) };
    }
    case 'lastWeek': {
      const from = addDays(startOfWeek(today), -7);
      return { from, to: addDays(from, 6) };
    }
    case 'thisMonth':
      return { from: startOfMonth(today), to: endOfMonth(today) };
    default: {
      const exhaustive: never = preset;
      throw new Error(`Unhandled preset: ${String(exhaustive)}`);
    }
  }
}

function TargetBar({ row }: { row: ReportRow }): React.JSX.Element {
  const { t, format } = useI18n();
  const targetMinutes = row.weeklyTargetHours * 60;
  const ratio = targetMinutes > 0 ? row.workedMinutes / targetMinutes : 0;
  return (
    <div className="min-w-36">
      <p className="text-xs text-slate-700 tabular-nums dark:text-slate-300">
        {t('reports.targetOf', { worked: format.hours(row.workedMinutes), target: format.hours(targetMinutes) })}
      </p>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-300/50 dark:bg-white/10" aria-hidden="true">
        <div
          className={cn('h-full rounded-full', ratio > 1 ? 'bg-violet-500' : ratio >= 0.9 ? 'bg-emerald-500' : 'bg-amber-400')}
          style={{ width: `${Math.min(100, Math.round(ratio * 100))}%` }}
        />
      </div>
    </div>
  );
}

export function ReportsPanel(): React.JSX.Element {
  const { t, format, errorMessage } = useI18n();
  const today = todayDate();
  const [preset, setPreset] = useState<RangePreset>('thisWeek');
  const [range, setRange] = useState(() => presetRange('thisWeek', today));
  const [groupBy, setGroupBy] = useState<ReportGroup>('day');
  const [userId, setUserId] = useState('');
  const employees = useEmployees();
  const exportReport = useExportReport();

  const isRangeValid = Boolean(range.from && range.to && range.to >= range.from);
  const params: ReportParams = { from: range.from, to: range.to, groupBy, userId: userId || undefined };
  const summary = useReportSummary(params, isRangeValid);

  const choosePreset = (next: RangePreset): void => {
    setPreset(next);
    if (next !== 'custom') setRange(presetRange(next, today));
  };

  const handleExport = async (): Promise<void> => {
    try {
      await exportReport.mutateAsync(params);
      toast.success(t('reports.exported'));
    } catch (error: unknown) {
      toast.error(errorMessage(error));
    }
  };

  const periodLabel = (row: ReportRow): string => {
    switch (groupBy) {
      case 'day':
        return format.weekday(row.periodStart, 'long');
      case 'week':
        return t('reports.weekOf', { date: format.date(row.periodStart, 'short') });
      case 'month':
        return format.month(row.periodStart);
      default: {
        const exhaustive: never = groupBy;
        throw new Error(`Unhandled group: ${String(exhaustive)}`);
      }
    }
  };

  const groupLabels: Record<ReportGroup, string> = {
    day: t('reports.group.day'),
    week: t('reports.group.week'),
    month: t('reports.group.month'),
  };
  const presetLabels: Record<RangePreset, string> = {
    thisWeek: t('reports.range.thisWeek'),
    lastWeek: t('reports.range.lastWeek'),
    thisMonth: t('reports.range.thisMonth'),
    custom: t('reports.range.custom'),
  };

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">{t('reports.range')}</span>
            <div className="inline-flex rounded-xl border border-white/70 bg-white/45 p-1 backdrop-blur-md dark:border-white/10 dark:bg-white/5" role="group" aria-label={t('reports.range')}>
              {PRESETS.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={preset === value}
                  onClick={() => choosePreset(value)}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                    preset === value
                      ? 'bg-white/90 text-blue-700 shadow-sm dark:bg-white/10 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
                  )}
                >
                  {presetLabels[value]}
                </button>
              ))}
            </div>
          </div>
          <InputField
            label={t('common.from')}
            type="date"
            className="w-40"
            value={range.from}
            onChange={(e) => {
              setPreset('custom');
              setRange((r) => ({ ...r, from: e.target.value }));
            }}
          />
          <InputField
            label={t('common.to')}
            type="date"
            className="w-40"
            value={range.to}
            min={range.from}
            error={isRangeValid ? undefined : t('reports.invalidRange')}
            onChange={(e) => {
              setPreset('custom');
              setRange((r) => ({ ...r, to: e.target.value }));
            }}
          />
          <SelectField
            label={t('reports.groupBy')}
            className="w-36"
            value={groupBy}
            onChange={(event) => {
              const parsed = reportGroupSchema.safeParse(event.target.value);
              if (parsed.success) setGroupBy(parsed.data);
            }}
          >
            {reportGroupSchema.options.map((value) => (
              <option key={value} value={value}>
                {groupLabels[value]}
              </option>
            ))}
          </SelectField>
          <SelectField label={t('common.employee')} className="w-52" value={userId} onChange={(e) => setUserId(e.target.value)}>
            <option value="">{t('common.allEmployees')}</option>
            {(employees.data ?? []).map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.name}
              </option>
            ))}
          </SelectField>
          <Button
            className="ms-auto"
            icon={<Download className="size-4" aria-hidden="true" />}
            isLoading={exportReport.isPending}
            disabled={!isRangeValid}
            onClick={() => void handleExport()}
          >
            {exportReport.isPending ? t('reports.exporting') : t('reports.export')}
          </Button>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {!isRangeValid ? (
          <EmptyState message={t('reports.invalidRange')} />
        ) : summary.isPending ? (
          <TableSkeleton columns={6} />
        ) : summary.error ? (
          <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />
        ) : summary.data.rows.length === 0 ? (
          <EmptyState message={t('reports.empty')} />
        ) : (
          <Table className={summary.isPlaceholderData ? 'opacity-60' : undefined}>
            <thead>
              <tr>
                <Th>{t('reports.col.period')}</Th>
                <Th>{t('reports.col.employee')}</Th>
                <Th className="text-end">{t('reports.col.entries')}</Th>
                <Th className="text-end">{t('reports.col.worked')}</Th>
                <Th className="text-end">{t('reports.col.overtime')}</Th>
                <Th className="text-end">{t('reports.col.late')}</Th>
                {groupBy === 'week' ? <Th>{t('reports.col.target')}</Th> : null}
              </tr>
            </thead>
            <tbody>
              {summary.data.rows.map((row) => (
                <Tr key={`${row.periodStart}|${row.userId}`}>
                  <Td>{periodLabel(row)}</Td>
                  <Td className="font-medium text-slate-900 dark:text-white">{row.employeeName}</Td>
                  <Td className="text-end tabular-nums">{format.number(row.entries)}</Td>
                  <Td className="text-end font-medium tabular-nums">{format.duration(row.workedMinutes)}</Td>
                  <Td className={cn('text-end tabular-nums', row.overtimeMinutes > 0 && 'font-medium text-violet-600 dark:text-violet-400')}>
                    {row.overtimeMinutes > 0 ? format.duration(row.overtimeMinutes) : t('common.noValue')}
                  </Td>
                  <Td className={cn('text-end tabular-nums', row.lateArrivals > 0 && 'font-medium text-accent-600 dark:text-rose-400')}>
                    {format.number(row.lateArrivals)}
                  </Td>
                  {groupBy === 'week' ? (
                    <Td>
                      <TargetBar row={row} />
                    </Td>
                  ) : null}
                </Tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-white/80 bg-white/45 font-semibold dark:border-white/10 dark:bg-white/5">
              <tr>
                <Td className="text-slate-900 dark:text-white" colSpan={2}>
                  {t('common.total')}
                </Td>
                <Td className="text-end tabular-nums">{format.number(summary.data.totals.entries)}</Td>
                <Td className="text-end tabular-nums">{format.duration(summary.data.totals.workedMinutes)}</Td>
                <Td className="text-end tabular-nums">{format.duration(summary.data.totals.overtimeMinutes)}</Td>
                <Td className="text-end tabular-nums">{format.number(summary.data.totals.lateArrivals)}</Td>
                {groupBy === 'week' ? <Td /> : null}
              </tr>
            </tfoot>
          </Table>
        )}
      </Card>
    </div>
  );
}
