import type { CSSProperties, ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { AlertTriangle, ChartColumn, Clock, Download, Hourglass, Radio, RefreshCw } from 'lucide-react';
import type { TimeEntry } from '@time-tracker/shared';
import { useI18n } from '../../i18n/I18nProvider';
import { useTimeEntries } from '../../features/time-entries/api';
import { useExportReport, useReportSummary } from '../../features/reports/api';
import { useEmployees } from '../../features/employees/useEmployees';
import { useLiveEntries } from '../../features/realtime/useLiveEntries';
import { addDays, dateRange, startOfWeek, todayDate } from '../../lib/time';
import { useNow } from '../../lib/useNow';
import { cn } from '@/lib/utils';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/shadcn/card';
import { Badge } from '@/components/shadcn/badge';
import { Button } from '@/components/shadcn/button';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/shadcn/chart';
import type { ChartConfig, ChartTooltipItem } from '@/components/shadcn/chart';
import { Skeleton } from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/ErrorState';
import { EmptyState } from '../../components/ui/EmptyState';
import { PersonAvatar } from '../../components/ui/PersonAvatar';
import { CardMenu } from '../../components/ui/CardMenu';
import type { CardMenuAction } from '../../components/ui/CardMenu';

const DONUT_COLORS = ['#3B82F6', '#22C55E', '#FACC15', '#F97316', '#EC4899', '#8B5CF6'] as const;

/* ------------------------------------------------------------------ KPI visuals */

function MiniBars({ values, label }: { values: readonly number[]; label: string }): React.JSX.Element {
  const max = Math.max(1, ...values);
  return (
    <div className="flex h-10 items-end gap-[3px]" role="img" aria-label={label}>
      {values.map((value, index) => {
        const ratio = value / max;
        return (
          <span
            key={index}
            className={cn(
              'w-1 rounded-full',
              ratio >= 0.6 ? 'bg-gradient-to-t from-blue-500 to-indigo-500' : 'bg-indigo-300/80 dark:bg-indigo-400/50',
            )}
            style={{ height: `${Math.max(12, ratio * 100)}%` }}
          />
        );
      })}
    </div>
  );
}

/** Multicolour progress ring ("Task Progress" in the reference). */
function DonutRing({ percent, label, centre }: { percent: number; label: string; centre: string }): React.JSX.Element {
  const clamped = Math.max(0, Math.min(100, percent));
  const step = clamped / DONUT_COLORS.length;
  const stops = DONUT_COLORS.map((color, i) => `${color} ${(i * step).toFixed(2)}% ${((i + 1) * step).toFixed(2)}%`);
  const background = `conic-gradient(${[...stops, `rgb(148 163 184 / 0.25) ${clamped}% 100%`].join(', ')})`;
  return (
    <div className="relative size-16 shrink-0 rounded-full" style={{ background }} role="img" aria-label={label}>
      <div className="absolute inset-[10px] flex items-center justify-center rounded-full bg-white/95 text-[11px] font-semibold text-slate-800 tabular-nums shadow-inner dark:bg-slate-900 dark:text-slate-100">
        {centre}
      </div>
    </div>
  );
}

interface KpiCardProps {
  label: string;
  value: string | undefined;
  delta?: { text: string; isPositive: boolean } | undefined;
  hint?: string | undefined;
  visual?: ReactNode;
  action?: ReactNode;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
}

function KpiCard({ label, value, delta, hint, visual, action, isLoading, error, onRetry }: KpiCardProps): React.JSX.Element {
  const { t, errorMessage } = useI18n();
  return (
    <Card className="justify-between gap-3 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <CardTitle>{label}</CardTitle>
        {action}
      </div>
      {isLoading ? (
        <div className="flex items-end justify-between gap-3" role="status" aria-busy="true">
          <div className="space-y-2">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-10 w-16" />
        </div>
      ) : error ? (
        <div role="alert">
          <p className="text-sm text-rose-600 dark:text-rose-400">{errorMessage(error)}</p>
          <button type="button" onClick={onRetry} className="mt-1 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
            {t('common.retry')}
          </button>
        </div>
      ) : (
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[30px] leading-none font-medium tracking-tight text-slate-900 tabular-nums dark:text-white">
                {value}
              </span>
              {delta ? (
                <span
                  className={cn(
                    'text-xs font-semibold tabular-nums',
                    delta.isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400',
                  )}
                >
                  {delta.text}
                </span>
              ) : null}
            </p>
            {hint ? <p className="mt-2 truncate text-xs text-slate-600 dark:text-slate-400">{hint}</p> : null}
          </div>
          {visual}
        </div>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ list rows */

type AttentionTone = 'late' | 'pending' | 'onShift';

const ATTENTION_BAR: Record<AttentionTone, string> = {
  late: 'border-rose-500',
  pending: 'border-amber-500',
  onShift: 'border-blue-500',
};
const ATTENTION_BADGE = { late: 'destructive', pending: 'warning', onShift: 'default' } as const satisfies Record<AttentionTone, string>;

interface AttentionItem {
  readonly entry: TimeEntry;
  readonly tone: AttentionTone;
}

function AttentionRow({ item }: { item: AttentionItem }): React.JSX.Element {
  const { t, format } = useI18n();
  const { entry, tone } = item;
  const subtitle =
    tone === 'pending'
      ? `${format.date(entry.workDate)} · ${format.duration(entry.workedMinutes)}`
      : tone === 'late'
        ? t('dashboard.attention.clockedInAt', { time: format.time(entry.clockIn) })
        : t('dashboard.live.since', { time: format.time(entry.clockIn) });
  const pill =
    tone === 'late'
      ? t('dashboard.attention.late')
      : tone === 'pending'
        ? t('dashboard.attention.pending')
        : t('dashboard.attention.onShift');
  return (
    <li className={cn('flex items-center gap-3 rounded-e-lg border-s-[3px] ps-3', ATTENTION_BAR[tone])}>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-slate-800 dark:text-slate-100">{entry.employeeName}</p>
        <p className="truncate text-xs text-slate-600 dark:text-slate-400">{subtitle}</p>
      </div>
      <Badge variant={ATTENTION_BADGE[tone]}>{pill}</Badge>
    </li>
  );
}

function ActivityRow({ entry, today }: { entry: TimeEntry; today: string }): React.JSX.Element {
  const { t, format } = useI18n();
  const name = entry.employeeName;
  const text =
    entry.status === 'approved'
      ? t('dashboard.activity.approved', { name })
      : entry.status === 'corrected'
        ? t('dashboard.activity.corrected', { name })
        : entry.clockOut
          ? t('dashboard.activity.clockedOut', { name })
          : entry.isOnBreak
            ? t('dashboard.activity.onBreak', { name })
            : t('dashboard.activity.clockedIn', { name });
  const instant = entry.clockOut ?? entry.clockIn;
  return (
    <li className="flex items-center gap-3 py-2">
      <PersonAvatar name={name} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-slate-800 dark:text-slate-100">{text}</p>
        <p className="truncate text-[11px] text-slate-600 dark:text-slate-400">
          {entry.shift?.location ?? t('dashboard.live.noShift')} · {format.duration(entry.workedMinutes)}
        </p>
      </div>
      <span className="shrink-0 text-xs text-slate-600 tabular-nums dark:text-slate-400">
        {entry.workDate === today ? format.time(instant) : format.dateTime(instant)}
      </span>
    </li>
  );
}

function LiveRow({ entry, now }: { entry: TimeEntry; now: Date }): React.JSX.Element {
  const { t, format } = useI18n();
  const elapsedSeconds = (now.getTime() - new Date(entry.clockIn).getTime()) / 1000;
  return (
    <li className="flex items-center gap-3 py-2">
      <PersonAvatar name={entry.employeeName} status={entry.isOnBreak ? 'break' : 'online'} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-slate-800 dark:text-slate-100">{entry.employeeName}</p>
        <p
          className={cn(
            'flex items-center gap-1 text-[11px]',
            entry.isOnBreak ? 'text-amber-700 dark:text-amber-300' : 'text-green-700 dark:text-green-400',
          )}
        >
          <span className={cn('size-1.5 rounded-full', entry.isOnBreak ? 'bg-amber-400' : 'bg-green-500')} aria-hidden="true" />
          {entry.isOnBreak ? t('dashboard.live.onBreak') : t('dashboard.live.working')}
          {entry.isLate ? (
            <span className="text-rose-600 dark:text-rose-400">· {t('entries.late', { minutes: format.number(entry.lateMinutes) })}</span>
          ) : null}
        </p>
      </div>
      <span className="font-mono text-xs font-semibold text-slate-800 tabular-nums dark:text-slate-100" dir="ltr">
        {format.timer(elapsedSeconds)}
      </span>
    </li>
  );
}

function ListSkeleton({ rows, isAvatar = true }: { rows: number; isAvatar?: boolean }): React.JSX.Element {
  return (
    <ul className="space-y-3" role="status" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex items-center gap-3">
          {isAvatar ? <Skeleton className="size-8 rounded-full" /> : <Skeleton className="h-9 w-[3px]" />}
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-4 w-12" />
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ page */

export function DashboardPage(): React.JSX.Element {
  const { t, format, dir, errorMessage } = useI18n();
  const navigate = useNavigate();
  const isLive = useLiveEntries();
  const now = useNow(1000);
  const today = todayDate();
  const weekStart = startOfWeek(today);
  const weekEnd = addDays(weekStart, 6);
  const lastWeekStart = addDays(weekStart, -7);
  const lastWeekEnd = addDays(weekStart, -1);

  const openEntries = useTimeEntries({ open: true, pageSize: 100 });
  const todayEntries = useTimeEntries({ from: today, to: today, pageSize: 100 });
  const pendingEntries = useTimeEntries({ status: 'pending', pageSize: 10 });
  const recentEntries = useTimeEntries({ pageSize: 6 });
  const week = useReportSummary({ from: weekStart, to: weekEnd, groupBy: 'day' });
  const lastWeek = useReportSummary({ from: lastWeekStart, to: lastWeekEnd, groupBy: 'day' });
  const todaySummary = useReportSummary({ from: today, to: today, groupBy: 'day' });
  const employees = useEmployees();
  const exportReport = useExportReport();

  const refresh = async (...queries: ReadonlyArray<{ refetch: () => Promise<unknown> }>): Promise<void> => {
    await Promise.all(queries.map((query) => query.refetch()));
    toast.success(t('dashboard.menu.refreshed'));
  };

  const exportWeek = async (): Promise<void> => {
    try {
      await exportReport.mutateAsync({ from: weekStart, to: weekEnd, groupBy: 'day' });
      toast.success(t('reports.exported'));
    } catch (error: unknown) {
      toast.error(errorMessage(error));
    }
  };

  // Per-day aggregates for the last 14 days (last week + this week).
  const sumByDay = (field: 'workedMinutes' | 'overtimeMinutes' | 'entries'): Map<string, number> => {
    const map = new Map<string, number>();
    for (const row of [...(lastWeek.data?.rows ?? []), ...(week.data?.rows ?? [])]) {
      map.set(row.periodStart, (map.get(row.periodStart) ?? 0) + row[field]);
    }
    return map;
  };
  const workedByDay = sumByDay('workedMinutes');
  const overtimeByDay = sumByDay('overtimeMinutes');
  const entriesByDay = sumByDay('entries');
  const fourteenDays = dateRange(lastWeekStart, weekEnd).filter((day) => day <= today);
  const thisWeekDays = dateRange(weekStart, weekEnd);

  const weekWorked = week.data?.totals.workedMinutes ?? 0;
  const lastWeekToDate = dateRange(lastWeekStart, addDays(today, -7)).reduce((sum, day) => sum + (workedByDay.get(day) ?? 0), 0);
  const hoursDelta =
    week.data && lastWeek.data && lastWeekToDate > 0
      ? Math.round(((weekWorked - lastWeekToDate) / lastWeekToDate) * 100)
      : null;
  const targetMinutes = (employees.data ?? []).reduce((sum, e) => sum + e.weeklyTargetHours * 60, 0);
  const targetPercent = targetMinutes > 0 ? Math.round((weekWorked / targetMinutes) * 100) : 0;
  const weekEntries = week.data?.totals.entries ?? 0;
  const onTimeRate = weekEntries > 0 ? Math.round((1 - (week.data?.totals.lateArrivals ?? 0) / weekEntries) * 100) : null;
  const percent = (value: number): string => t('common.percent', { value: format.number(value) });

  const chartData = thisWeekDays.map((day, index) => ({
    label: format.weekday(day),
    // Today is still in progress: plot it only once hours exist, otherwise the line falsely dives to 0.
    thisWeek:
      day < today || (day === today && (workedByDay.get(day) ?? 0) > 0) ? (workedByDay.get(day) ?? 0) : null,
    lastWeek: workedByDay.get(addDays(day, -7)) ?? 0,
    index,
  }));
  const hasHours = chartData.some((point) => (point.thisWeek ?? 0) > 0 || point.lastWeek > 0);
  const chartConfig: ChartConfig = {
    thisWeek: { label: t('dashboard.chart.thisWeek'), color: 'var(--chart-1)' },
    lastWeek: { label: t('dashboard.chart.lastWeek'), color: 'var(--chart-2)' },
  };

  // "Needs attention": late today → pending approval → on shift.
  const seen = new Set<string>();
  const attention: AttentionItem[] = [];
  const pushItems = (items: readonly TimeEntry[], tone: AttentionTone): void => {
    for (const entry of items) {
      if (seen.has(entry.id)) continue;
      seen.add(entry.id);
      attention.push({ entry, tone });
    }
  };
  pushItems((todayEntries.data?.items ?? []).filter((e) => e.isLate), 'late');
  pushItems((pendingEntries.data?.items ?? []).filter((e) => e.clockOut !== null), 'pending');
  pushItems((openEntries.data?.items ?? []).filter((e) => !e.isLate), 'onShift');
  const attentionItems = attention.slice(0, 4);
  const attentionLoading = todayEntries.isPending || pendingEntries.isPending || openEntries.isPending;
  const attentionError = todayEntries.error ?? pendingEntries.error ?? openEntries.error;

  const openItems = openEntries.data?.items ?? [];
  const onBreakCount = openItems.filter((e) => e.isOnBreak).length;

  const menuLabel = t('dashboard.menu.label');
  const viewEntriesAction: CardMenuAction = {
    label: t('dashboard.menu.viewEntries'),
    icon: <Clock aria-hidden="true" />,
    onSelect: () => void navigate('/time-entries'),
  };
  const openReportsAction: CardMenuAction = {
    label: t('dashboard.menu.openReports'),
    icon: <ChartColumn aria-hidden="true" />,
    onSelect: () => void navigate('/shifts?tab=reports'),
  };
  const refreshAction = (...queries: ReadonlyArray<{ refetch: () => Promise<unknown> }>): CardMenuAction => ({
    label: t('dashboard.menu.refresh'),
    icon: <RefreshCw aria-hidden="true" />,
    onSelect: () => void refresh(...queries),
  });

  return (
    <div className="space-y-4">
      <h1 className="sr-only">{t('dashboard.title')}</h1>

      {/* Row 1 — KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={t('dashboard.kpi.clockedIn')}
          value={openEntries.data ? format.number(openEntries.data.total) : undefined}
          hint={t('dashboard.kpi.clockedInHint', { count: format.number(onBreakCount) })}
          visual={
            week.data && lastWeek.data ? (
              <MiniBars values={fourteenDays.map((d) => entriesByDay.get(d) ?? 0)} label={t('dashboard.kpi.clockInsTrend')} />
            ) : null
          }
          action={<CardMenu label={menuLabel} actions={[viewEntriesAction, refreshAction(openEntries, week, lastWeek)]} />}
          isLoading={openEntries.isPending}
          error={openEntries.error}
          onRetry={() => void openEntries.refetch()}
        />
        <KpiCard
          label={t('dashboard.kpi.hoursWeek')}
          value={week.data ? format.hours(weekWorked) : undefined}
          delta={
            hoursDelta === null
              ? undefined
              : { text: `${hoursDelta >= 0 ? '+' : '−'}${percent(Math.abs(hoursDelta))}`, isPositive: hoursDelta >= 0 }
          }
          hint={
            targetMinutes > 0
              ? t('dashboard.kpi.targetProgress', { percent: percent(targetPercent) })
              : t('dashboard.kpi.hoursWeekHint', { count: format.number(weekEntries) })
          }
          visual={
            targetMinutes > 0 ? (
              <DonutRing
                percent={targetPercent}
                centre={percent(targetPercent)}
                label={t('dashboard.kpi.targetProgress', { percent: percent(targetPercent) })}
              />
            ) : null
          }
          isLoading={week.isPending}
          error={week.error}
          onRetry={() => void week.refetch()}
        />
        <KpiCard
          label={t('dashboard.kpi.overtime')}
          value={week.data ? format.duration(week.data.totals.overtimeMinutes) : undefined}
          hint={t('dashboard.kpi.overtimeHint')}
          visual={
            week.data && lastWeek.data ? (
              <MiniBars values={fourteenDays.map((d) => overtimeByDay.get(d) ?? 0)} label={t('dashboard.kpi.overtimeTrend')} />
            ) : null
          }
          action={<CardMenu label={menuLabel} actions={[openReportsAction, refreshAction(week, lastWeek)]} />}
          isLoading={week.isPending}
          error={week.error}
          onRetry={() => void week.refetch()}
        />
        <KpiCard
          label={t('dashboard.kpi.late')}
          value={todaySummary.data ? format.number(todaySummary.data.totals.lateArrivals) : undefined}
          hint={t('dashboard.kpi.lateHint')}
          visual={
            <span className="flex size-10 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
              <AlertTriangle className="size-5" aria-hidden="true" />
            </span>
          }
          action={<CardMenu label={menuLabel} actions={[viewEntriesAction, refreshAction(todaySummary, todayEntries)]} />}
          isLoading={todaySummary.isPending}
          error={todaySummary.error}
          onRetry={() => void todaySummary.refetch()}
        />
      </div>

      {/* Row 2 — hours overview + needs attention */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="items-start">
            <CardTitle className="pt-1">{t('dashboard.chart.title')}</CardTitle>
            <CardAction className="items-start gap-6">
              <div>
                <p className="text-xs text-slate-600 dark:text-slate-400">{t('dashboard.chart.totalHours')}</p>
                <p className="text-xl font-semibold text-slate-900 tabular-nums dark:text-white">
                  {week.data ? format.hours(weekWorked) : t('common.noValue')}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-600 dark:text-slate-400">{t('dashboard.chart.onTimeRate')}</p>
                <p className="text-xl font-semibold text-slate-900 tabular-nums dark:text-white">
                  {onTimeRate === null ? t('common.noValue') : percent(onTimeRate)}
                </p>
              </div>
              <CardMenu
                label={menuLabel}
                actions={[
                  openReportsAction,
                  {
                    label: t('dashboard.menu.exportWeek'),
                    icon: <Download aria-hidden="true" />,
                    onSelect: () => void exportWeek(),
                  },
                  refreshAction(week, lastWeek),
                ]}
              />
            </CardAction>
          </CardHeader>
          <CardContent>
            {week.isPending || lastWeek.isPending ? (
              <Skeleton className="h-64 w-full rounded-xl" />
            ) : week.error ?? lastWeek.error ? (
              <ErrorState
                error={week.error ?? lastWeek.error}
                onRetry={() => {
                  void week.refetch();
                  void lastWeek.refetch();
                }}
              />
            ) : !hasHours ? (
              <EmptyState message={t('dashboard.chart.empty')} />
            ) : (
              <>
                <div dir="ltr">
                  <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
                    <AreaChart data={chartData} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="fill-last-week" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--color-lastWeek)" stopOpacity={0.28} />
                          <stop offset="100%" stopColor="var(--color-lastWeek)" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="fill-this-week" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--color-thisWeek)" stopOpacity={0.12} />
                          <stop offset="100%" stopColor="var(--color-thisWeek)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} strokeDasharray="0" />
                      <XAxis
                        dataKey="label"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={10}
                        fontSize={11}
                        reversed={dir === 'rtl'}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        width={36}
                        fontSize={11}
                        orientation={dir === 'rtl' ? 'right' : 'left'}
                        tickFormatter={(value: number) => format.number(value / 60)}
                      />
                      <ChartTooltip
                        cursor={{ stroke: '#94a3b8', strokeDasharray: '4 4' }}
                        content={({ active, payload, label }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          const items: ChartTooltipItem[] = payload.flatMap((p) =>
                            typeof p.value === 'number' ? [{ key: String(p.dataKey), value: format.duration(p.value) }] : [],
                          );
                          return <ChartTooltipContent label={String(label ?? '')} items={items} />;
                        }}
                      />
                      <Area
                        dataKey="lastWeek"
                        type="monotone"
                        stroke="var(--color-lastWeek)"
                        strokeWidth={2.25}
                        fill="url(#fill-last-week)"
                        dot={{ r: 3, fill: 'var(--color-lastWeek)', strokeWidth: 0 }}
                        activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }}
                      />
                      <Area
                        dataKey="thisWeek"
                        type="monotone"
                        stroke="var(--color-thisWeek)"
                        strokeWidth={2.25}
                        fill="url(#fill-this-week)"
                        connectNulls={false}
                        dot={{ r: 3, fill: 'var(--color-thisWeek)', strokeWidth: 0 }}
                        activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ChartContainer>
                </div>
                <div className="mt-2 flex flex-wrap justify-center gap-4 text-xs text-slate-600 dark:text-slate-400">
                  {(['thisWeek', 'lastWeek'] as const).map((key) => (
                    <span key={key} className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full" style={{ background: chartConfig[key]?.color } as CSSProperties} aria-hidden="true" />
                      {chartConfig[key]?.label}
                    </span>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('dashboard.attention.title')}</CardTitle>
            <CardMenu label={menuLabel} actions={[viewEntriesAction, refreshAction(todayEntries, pendingEntries, openEntries)]} />
          </CardHeader>
          <CardContent className="flex flex-1 flex-col">
            {attentionLoading ? (
              <ListSkeleton rows={3} isAvatar={false} />
            ) : attentionError ? (
              <ErrorState
                error={attentionError}
                onRetry={() => {
                  void todayEntries.refetch();
                  void pendingEntries.refetch();
                  void openEntries.refetch();
                }}
              />
            ) : attentionItems.length === 0 ? (
              <EmptyState message={t('dashboard.attention.empty')} />
            ) : (
              <ul className="space-y-4">
                {attentionItems.map((item) => (
                  <AttentionRow key={item.entry.id} item={item} />
                ))}
              </ul>
            )}
            <div className="mt-auto flex justify-center pt-5">
              <Button size="sm" className="px-5" onClick={() => void navigate('/time-entries')}>
                {t('dashboard.attention.viewAll')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 3 — recent activity + who is clocked in (Realtime) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t('dashboard.activity.title')}</CardTitle>
            <CardMenu label={menuLabel} actions={[viewEntriesAction, refreshAction(recentEntries)]} />
          </CardHeader>
          <CardContent>
            {recentEntries.isPending ? (
              <ListSkeleton rows={4} />
            ) : recentEntries.error ? (
              <ErrorState error={recentEntries.error} onRetry={() => void recentEntries.refetch()} />
            ) : recentEntries.data.items.length === 0 ? (
              <EmptyState message={t('dashboard.activity.empty')} />
            ) : (
              <ul className="divide-y divide-white/60 dark:divide-white/5">
                {recentEntries.data.items.map((entry) => (
                  <ActivityRow key={entry.id} entry={entry} today={today} />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('dashboard.live.title')}</CardTitle>
            <CardAction>
              <Badge variant={isLive ? 'success' : 'secondary'}>
                <Radio className={cn(isLive && 'animate-pulse')} aria-hidden="true" />
                {isLive ? t('dashboard.live.subtitle') : t('common.loading')}
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent>
            {openEntries.isPending ? (
              <ListSkeleton rows={3} />
            ) : openEntries.error ? (
              <ErrorState error={openEntries.error} onRetry={() => void openEntries.refetch()} />
            ) : openItems.length === 0 ? (
              <EmptyState message={t('dashboard.live.empty')} icon={<Hourglass className="size-6" aria-hidden="true" />} />
            ) : (
              <ul className="max-h-72 overflow-y-auto pe-1">
                {openItems.map((entry) => (
                  <LiveRow key={entry.id} entry={entry} now={now} />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
