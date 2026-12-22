import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, MapPin, Plus } from 'lucide-react';
import type { Shift } from '@time-tracker/shared';
import { useI18n } from '../../i18n/I18nProvider';
import { useWeekShifts } from '../../features/shifts/api';
import { useEmployees } from '../../features/employees/useEmployees';
import { addDays, dateRange, startOfWeek, todayDate, zonedDate } from '../../lib/time';
import { cn } from '../../lib/cn';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/ErrorState';
import { EmptyState } from '../../components/ui/EmptyState';
import { ShiftModal, useLocationLabel } from './ShiftModal';
import type { ShiftModalState } from './ShiftModal';

export function ShiftPlanner(): React.JSX.Element {
  const { t, format } = useI18n();
  const today = todayDate();
  const [weekStart, setWeekStart] = useState(() => startOfWeek(today));
  const [modal, setModal] = useState<ShiftModalState | null>(null);
  const employees = useEmployees();
  const shifts = useWeekShifts(weekStart);
  const locationLabel = useLocationLabel();
  const days = dateRange(weekStart, addDays(weekStart, 6));

  const byCell = new Map<string, Shift[]>();
  for (const shift of shifts.data?.items ?? []) {
    if (shift.status !== 'planned') continue;
    const key = `${shift.userId}|${zonedDate(shift.plannedStart)}`;
    const list = byCell.get(key) ?? [];
    list.push(shift);
    byCell.set(key, list);
  }
  for (const list of byCell.values()) list.sort((a, b) => a.plannedStart.localeCompare(b.plannedStart));

  const employeeList = employees.data ?? [];
  const isLoading = employees.isPending || shifts.isPending;
  const error = employees.error ?? shifts.error;
  const plannedCount = (shifts.data?.items ?? []).filter((s) => s.status === 'planned').length;

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title={t('shifts.week', { date: format.date(weekStart, 'long') })}
        subtitle={shifts.data ? t('shifts.weekTotal', { count: format.number(plannedCount) }) : undefined}
        actions={
          <>
            <Button variant="secondary" size="icon" aria-label={t('shifts.prevWeek')} onClick={() => setWeekStart((w) => addDays(w, -7))}>
              <ChevronLeft className="size-4 rtl:-scale-x-100" aria-hidden="true" />
            </Button>
            <Button
              variant="secondary"
              icon={<CalendarDays className="size-4" aria-hidden="true" />}
              onClick={() => setWeekStart(startOfWeek(today))}
            >
              {t('shifts.thisWeek')}
            </Button>
            <Button variant="secondary" size="icon" aria-label={t('shifts.nextWeek')} onClick={() => setWeekStart((w) => addDays(w, 7))}>
              <ChevronRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
            </Button>
          </>
        }
      />
      {isLoading ? (
        <div className="space-y-3 p-5" role="status" aria-busy="true">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="grid grid-cols-8 gap-2">
              {Array.from({ length: 8 }, (_, j) => (
                <Skeleton key={j} className="h-14" />
              ))}
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState
          error={error}
          onRetry={() => {
            void employees.refetch();
            void shifts.refetch();
          }}
        />
      ) : employeeList.length === 0 ? (
        <EmptyState message={t('shifts.noEmployees')} />
      ) : (
        <div className={cn('overflow-x-auto', shifts.isPlaceholderData && 'opacity-60')}>
          <table className="w-full min-w-[56rem] table-fixed border-collapse text-sm">
            <thead>
              <tr>
                <th scope="col" className="sticky start-0 z-10 w-44 bg-white/70 px-3 py-2.5 text-start text-xs font-semibold tracking-wide text-slate-600 uppercase backdrop-blur-md dark:bg-slate-900/80 dark:text-slate-400">
                  {t('common.employee')}
                </th>
                {days.map((day) => (
                  <th
                    key={day}
                    scope="col"
                    className={cn(
                      'bg-white/40 px-2 py-2.5 text-center text-xs font-semibold dark:bg-white/5',
                      day === today ? 'text-blue-700 dark:text-blue-300' : 'text-slate-600 dark:text-slate-400',
                    )}
                  >
                    {format.weekday(day)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {employeeList.map((employee) => (
                <tr key={employee.id} className="border-t border-white/70 dark:border-white/10">
                  <th scope="row" className="sticky start-0 z-10 bg-white/70 px-3 py-2 text-start font-medium text-slate-900 backdrop-blur-md dark:bg-slate-900/80 dark:text-white">
                    <span className="block truncate">{employee.name}</span>
                  </th>
                  {days.map((day) => {
                    const cell = byCell.get(`${employee.id}|${day}`) ?? [];
                    return (
                      <td key={day} className={cn('h-20 border-s border-white/70 p-1 align-top dark:border-white/10', day === today && 'bg-blue-100/40 dark:bg-blue-500/10')}>
                        <div className="flex h-full flex-col gap-1">
                          {cell.map((shift) => (
                            <button
                              key={shift.id}
                              type="button"
                              onClick={() => setModal({ mode: 'edit', shift })}
                              className="w-full rounded-lg border-s-[3px] border-blue-500 bg-gradient-to-br from-blue-100/90 to-violet-100/80 px-2 py-1 text-start text-xs shadow-sm transition-colors hover:from-blue-100 hover:to-violet-200/80 dark:from-blue-500/20 dark:to-violet-500/20 dark:hover:from-blue-500/35 dark:hover:to-violet-500/35"
                            >
                              <span className="block font-semibold text-blue-700 tabular-nums dark:text-blue-200">
                                {format.time(shift.plannedStart)}–{format.time(shift.plannedEnd)}
                              </span>
                              <span className="flex items-center gap-1 truncate text-slate-600 dark:text-slate-300">
                                <MapPin className="size-3 shrink-0" aria-hidden="true" />
                                <span className="truncate">{locationLabel(shift.location)}</span>
                              </span>
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setModal({ mode: 'create', userId: employee.id, date: day })}
                            aria-label={`${t('shifts.addShift')} · ${employee.name} · ${format.date(day)}`}
                            className={cn(
                              'flex w-full flex-1 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-white/60 hover:text-blue-600 dark:text-slate-500 dark:hover:bg-white/10',
                              cell.length > 0 && 'min-h-6 flex-none',
                            )}
                          >
                            <Plus className="size-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {modal && employees.data ? (
        <ShiftModal state={modal} employees={employees.data} onClose={() => setModal(null)} />
      ) : null}
    </Card>
  );
}
