import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { z } from 'zod';
import { toast } from 'sonner';
import { Check, ChevronLeft, ChevronRight, Pencil, RotateCcw } from 'lucide-react';
import { entryStatusSchema } from '@time-tracker/shared';
import type { EntryStatus, TimeEntry } from '@time-tracker/shared';
import { useI18n } from '../../i18n/I18nProvider';
import { useApproveEntry, useTimeEntries } from '../../features/time-entries/api';
import { useEmployees } from '../../features/employees/useEmployees';
import { PageHeader } from '../../components/layout/AppLayout';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button } from '../../components/ui/Button';
import { InputField, SelectField } from '../../components/ui/Input';
import { Table, Td, Th, Tr } from '../../components/ui/Table';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/ErrorState';
import { EmptyState } from '../../components/ui/EmptyState';
import { PersonAvatar } from '../../components/ui/PersonAvatar';
import { CorrectEntryModal } from './CorrectEntryModal';

const PAGE_SIZE = 20;

interface Filters {
  userId: string;
  from: string;
  to: string;
  status: EntryStatus | '';
  isOpenOnly: boolean;
}

const EMPTY_FILTERS: Filters = { userId: '', from: '', to: '', status: '', isOpenOnly: false };

function EntryRow({
  entry,
  onCorrect,
  onApprove,
  isApproving,
}: {
  entry: TimeEntry;
  onCorrect: () => void;
  onApprove: () => void;
  isApproving: boolean;
}): React.JSX.Element {
  const { t, format } = useI18n();
  const canApprove = entry.clockOut !== null && entry.status !== 'approved';
  return (
    <Tr>
      <Td>
        <div className="flex items-center gap-3">
          <PersonAvatar name={entry.employeeName} />
          <div className="min-w-0">
            <p className="font-medium text-slate-900 dark:text-white">{entry.employeeName}</p>
        {entry.correctionNote && entry.correctedByName ? (
          <p className="max-w-44 truncate text-xs text-slate-600 dark:text-slate-400" title={entry.correctionNote}>
            {t('entries.correctedBy', { name: entry.correctedByName, note: entry.correctionNote })}
          </p>
        ) : null}
          </div>
        </div>
      </Td>
      <Td>{format.date(entry.workDate)}</Td>
      <Td className="tabular-nums">
        <div className="flex flex-col items-start gap-1">
          <span className="flex items-center gap-1.5">
            {format.time(entry.clockIn)}
            <span className="text-slate-400" aria-hidden="true">–</span>
            {entry.clockOut ? format.time(entry.clockOut) : <Badge tone="brand">{t('entries.open')}</Badge>}
          </span>
          {entry.isLate ? <Badge tone="danger">{t('entries.late', { minutes: format.number(entry.lateMinutes) })}</Badge> : null}
        </div>
      </Td>
      <Td className="tabular-nums">
        <span className="font-medium text-slate-900 dark:text-white">{format.duration(entry.workedMinutes)}</span>
        <span className="block text-xs text-slate-600 dark:text-slate-400">
          {t('entries.breaksLine', { duration: format.duration(entry.breakMinutes) })}
          {entry.autoBreakMinutes > 0
            ? ` · ${t('entries.autoBreak', { minutes: format.number(entry.autoBreakMinutes) })}`
            : null}
        </span>
      </Td>
      <Td className="tabular-nums">
        {entry.overtimeMinutes > 0 ? (
          <span className="font-medium text-violet-600 dark:text-violet-400">{format.duration(entry.overtimeMinutes)}</span>
        ) : (
          t('common.noValue')
        )}
      </Td>
      <Td>
        <StatusBadge status={entry.status} />
      </Td>
      <Td>
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<Pencil className="size-3.5" aria-hidden="true" />}
            onClick={onCorrect}
            aria-label={t('entries.correct')}
            title={t('entries.correct')}
          >
            <span className="hidden 2xl:inline">{t('entries.correct')}</span>
          </Button>
          <Button
            variant="success"
            size="sm"
            icon={<Check className="size-3.5" aria-hidden="true" />}
            disabled={!canApprove}
            isLoading={isApproving}
            onClick={onApprove}
            aria-label={t('entries.approve')}
            title={t('entries.approve')}
          >
            <span className="hidden 2xl:inline">{t('entries.approve')}</span>
          </Button>
        </div>
      </Td>
    </Tr>
  );
}

export function TimeEntriesPage(): React.JSX.Element {
  const { t, format, errorMessage } = useI18n();
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<TimeEntry | null>(null);
  const employees = useEmployees();
  const approve = useApproveEntry();
  const [searchParams, setSearchParams] = useSearchParams();
  const paramUserId = searchParams.get('userId');

  // Deep link from the header search / notifications: ?userId=<uuid> preselects the employee filter.
  useEffect(() => {
    if (!paramUserId) return;
    const parsed = z.uuid().safeParse(paramUserId);
    if (parsed.success) {
      setFilters({ ...EMPTY_FILTERS, userId: parsed.data });
      setPage(1);
    }
    setSearchParams({}, { replace: true });
  }, [paramUserId, setSearchParams]);

  const isRangeInvalid = Boolean(filters.from && filters.to && filters.to < filters.from);
  const entries = useTimeEntries({
    userId: filters.userId || undefined,
    from: filters.from || undefined,
    to: isRangeInvalid ? undefined : filters.to || undefined,
    status: filters.status || undefined,
    open: filters.isOpenOnly,
    page,
    pageSize: PAGE_SIZE,
  });

  const update = (patch: Partial<Filters>): void => {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(1);
  };

  const handleApprove = async (entry: TimeEntry): Promise<void> => {
    try {
      await approve.mutateAsync(entry.id);
      toast.success(t('entries.approved'));
    } catch (error: unknown) {
      toast.error(errorMessage(error));
    }
  };

  const total = entries.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <PageHeader title={t('entries.title')} subtitle={t('entries.subtitle')} />

      <Card className="mb-4 p-4">
        <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <SelectField
            label={t('common.employee')}
            className="lg:col-span-2"
            value={filters.userId}
            onChange={(event) => update({ userId: event.target.value })}
          >
            <option value="">{t('common.allEmployees')}</option>
            {(employees.data ?? []).map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.name}
              </option>
            ))}
          </SelectField>
          <InputField label={t('common.from')} type="date" value={filters.from} onChange={(e) => update({ from: e.target.value })} />
          <InputField
            label={t('common.to')}
            type="date"
            value={filters.to}
            min={filters.from || undefined}
            error={isRangeInvalid ? t('reports.invalidRange') : undefined}
            onChange={(e) => update({ to: e.target.value })}
          />
          <SelectField
            label={t('entries.filter.status')}
            value={filters.status}
            onChange={(event) => {
              const parsed = entryStatusSchema.safeParse(event.target.value);
              update({ status: parsed.success ? parsed.data : '' });
            }}
          >
            <option value="">{t('common.all')}</option>
            <option value="pending">{t('entries.status.pending')}</option>
            <option value="corrected">{t('entries.status.corrected')}</option>
            <option value="approved">{t('entries.status.approved')}</option>
          </SelectField>
          <div className="flex flex-col gap-2">
            <label className="flex h-10 items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                className="size-4 rounded accent-blue-600"
                checked={filters.isOpenOnly}
                onChange={(event) => update({ isOpenOnly: event.target.checked })}
              />
              {t('entries.filter.openOnly')}
            </label>
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            icon={<RotateCcw className="size-3.5" aria-hidden="true" />}
            onClick={() => {
              setFilters(EMPTY_FILTERS);
              setPage(1);
            }}
          >
            {t('entries.filter.reset')}
          </Button>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {entries.isPending ? (
          <TableSkeleton columns={7} />
        ) : entries.error ? (
          <ErrorState error={entries.error} onRetry={() => void entries.refetch()} />
        ) : entries.data.items.length === 0 ? (
          <EmptyState message={t('entries.empty')} />
        ) : (
          <>
            <Table className={entries.isPlaceholderData ? 'opacity-60' : undefined}>
              <thead>
                <tr>
                  <Th>{t('entries.col.employee')}</Th>
                  <Th>{t('entries.col.date')}</Th>
                  <Th>{t('entries.col.time')}</Th>
                  <Th>{t('entries.col.worked')}</Th>
                  <Th>{t('entries.col.overtime')}</Th>
                  <Th>{t('entries.col.status')}</Th>
                  <Th className="text-end">{t('common.actions')}</Th>
                </tr>
              </thead>
              <tbody>
                {entries.data.items.map((entry) => (
                  <EntryRow
                    key={entry.id}
                    entry={entry}
                    onCorrect={() => setEditing(entry)}
                    onApprove={() => void handleApprove(entry)}
                    isApproving={approve.isPending && approve.variables === entry.id}
                  />
                ))}
              </tbody>
            </Table>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/70 px-4 py-3 dark:border-white/10">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {t('common.pageOf', { page: format.number(page), pages: format.number(pages), total: format.number(total) })}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  icon={<ChevronLeft className="size-4 rtl:-scale-x-100" aria-hidden="true" />}
                >
                  {t('common.previous')}
                </Button>
                <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
                  {t('common.next')}
                  <ChevronRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {editing ? <CorrectEntryModal entry={editing} onClose={() => setEditing(null)} /> : null}
    </>
  );
}
