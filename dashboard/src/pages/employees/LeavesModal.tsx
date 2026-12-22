import { useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { CalendarPlus, Check, Pencil, Trash2, X } from 'lucide-react';
import { LEAVE_TYPES, createLeaveSchema } from '@time-tracker/shared';
import type { Employee, Leave, LeaveType } from '@time-tracker/shared';
import { useI18n } from '../../i18n/I18nProvider';
import type { TranslationKey } from '../../i18n/en';
import { useCreateLeave, useDeleteLeave, useLeaves, useUpdateLeave } from '../../features/leaves/api';
import { todayDate } from '../../lib/time';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import type { BadgeTone } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { InputField, SelectField, TextareaField } from '../../components/ui/Input';
import { ErrorState } from '../../components/ui/ErrorState';
import { EmptyState } from '../../components/ui/EmptyState';

export const LEAVE_TONE = {
  vacation: 'info',
  sick: 'danger',
  permission: 'warning',
  excuse: 'neutral',
} as const satisfies Record<LeaveType, BadgeTone>;

export function leaveTypeKey(type: LeaveType): TranslationKey {
  return `leaves.type.${type}`;
}

function dayCount(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
}

interface FormErrors {
  startDate?: string;
  endDate?: string;
}

const FORM_ID = 'leave-form';

export function LeavesModal({ employee, onClose }: { employee: Employee; onClose: () => void }): React.JSX.Element {
  const { t, format, errorMessage } = useI18n();
  const leaves = useLeaves({ userId: employee.id });
  const create = useCreateLeave();
  const update = useUpdateLeave();
  const remove = useDeleteLeave();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [type, setType] = useState<LeaveType>('vacation');
  const [startDate, setStartDate] = useState(todayDate());
  const [endDate, setEndDate] = useState(todayDate());
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  const resetForm = (): void => {
    setEditingId(null);
    setType('vacation');
    setStartDate(todayDate());
    setEndDate(todayDate());
    setNote('');
    setErrors({});
  };

  const startEditing = (leave: Leave): void => {
    setEditingId(leave.id);
    setConfirmingId(null);
    setType(leave.type);
    setStartDate(leave.startDate);
    setEndDate(leave.endDate);
    setNote(leave.note ?? '');
    setErrors({});
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const parsed = createLeaveSchema.safeParse({ userId: employee.id, type, startDate, endDate, note });
    if (!parsed.success) {
      const next: FormErrors = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === 'startDate') next.startDate = t('leaves.error.date');
        if (issue.path[0] === 'endDate') next.endDate = endDate ? t('leaves.error.dates') : t('leaves.error.date');
      }
      setErrors(next);
      return;
    }
    setErrors({});
    try {
      if (editingId) {
        await update.mutateAsync({
          id: editingId,
          input: { type, startDate, endDate, note: parsed.data.note ? parsed.data.note : null },
        });
        toast.success(t('leaves.updated'));
      } else {
        await create.mutateAsync(parsed.data);
        toast.success(t('leaves.created'));
      }
      resetForm();
    } catch (error: unknown) {
      toast.error(errorMessage(error));
    }
  };

  const handleDelete = async (leave: Leave): Promise<void> => {
    try {
      await remove.mutateAsync(leave.id);
      toast.success(t('leaves.deleted'));
      setConfirmingId(null);
      if (editingId === leave.id) resetForm();
    } catch (error: unknown) {
      toast.error(errorMessage(error));
    }
  };

  const isSaving = create.isPending || update.isPending;

  return (
    <Modal isOpen title={t('leaves.title', { name: employee.name })} subtitle={t('leaves.subtitle')} onClose={onClose}>
      <form id={FORM_ID} className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <SelectField
          label={t('leaves.field.type')}
          value={type}
          onChange={(event) => {
            const next = LEAVE_TYPES.find((value) => value === event.target.value);
            if (next) setType(next);
          }}
        >
          {LEAVE_TYPES.map((value) => (
            <option key={value} value={value}>
              {t(leaveTypeKey(value))}
            </option>
          ))}
        </SelectField>
        <div className="grid grid-cols-2 gap-3">
          <InputField
            label={t('leaves.field.from')}
            type="date"
            value={startDate}
            onChange={(event) => {
              setStartDate(event.target.value);
              if (endDate < event.target.value) setEndDate(event.target.value);
            }}
            error={errors.startDate}
            required
          />
          <InputField
            label={t('leaves.field.to')}
            type="date"
            value={endDate}
            min={startDate}
            onChange={(event) => setEndDate(event.target.value)}
            error={errors.endDate}
            required
          />
        </div>
        <TextareaField
          label={t('leaves.field.note')}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder={t('leaves.notePlaceholder')}
          maxLength={500}
          rows={2}
        />
        <div className="flex flex-wrap justify-end gap-2">
          {editingId ? (
            <Button variant="secondary" onClick={resetForm} disabled={isSaving} icon={<X className="size-4" aria-hidden="true" />}>
              {t('leaves.cancelEdit')}
            </Button>
          ) : null}
          <Button
            type="submit"
            form={FORM_ID}
            isLoading={isSaving}
            icon={
              editingId ? <Check className="size-4" aria-hidden="true" /> : <CalendarPlus className="size-4" aria-hidden="true" />
            }
          >
            {editingId ? t('leaves.saveChanges') : t('leaves.add')}
          </Button>
        </div>
      </form>

      <h3 className="mt-6 mb-3 text-sm font-semibold text-slate-900 dark:text-white">{t('leaves.history')}</h3>
      {leaves.isPending ? (
        <div className="space-y-2" aria-busy="true">
          {[0, 1].map((key) => (
            <div key={key} className="h-16 animate-pulse rounded-xl bg-white/50 dark:bg-white/5" />
          ))}
        </div>
      ) : leaves.error ? (
        <ErrorState error={leaves.error} onRetry={() => void leaves.refetch()} />
      ) : leaves.data.items.length === 0 ? (
        <EmptyState message={t('leaves.empty')} icon={<CalendarPlus className="size-6" aria-hidden="true" />} />
      ) : (
        <ul className="space-y-2">
          {leaves.data.items.map((leave) => {
            const days = dayCount(leave.startDate, leave.endDate);
            const isEditing = editingId === leave.id;
            return (
              <li
                key={leave.id}
                className={`rounded-xl border p-3 ${
                  isEditing
                    ? 'border-blue-300 bg-blue-50/70 dark:border-blue-400/40 dark:bg-blue-500/10'
                    : 'border-white/70 bg-white/45 dark:border-white/10 dark:bg-white/5'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={LEAVE_TONE[leave.type]}>{t(leaveTypeKey(leave.type))}</Badge>
                      <span className="text-sm font-medium text-slate-900 tabular-nums dark:text-white">
                        {leave.startDate === leave.endDate
                          ? format.date(leave.startDate)
                          : `${format.date(leave.startDate)} – ${format.date(leave.endDate)}`}
                      </span>
                      <span className="text-xs text-slate-600 dark:text-slate-400">
                        {days === 1 ? t('leaves.oneDay') : t('leaves.days', { count: format.number(days) })}
                      </span>
                    </div>
                    {leave.note ? <p className="text-sm break-words text-slate-700 dark:text-slate-300">{leave.note}</p> : null}
                    {leave.createdByName ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">{t('leaves.by', { name: leave.createdByName })}</p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {confirmingId === leave.id ? (
                      <>
                        <Button
                          size="sm"
                          variant="danger"
                          isLoading={remove.isPending}
                          onClick={() => void handleDelete(leave)}
                          icon={<Trash2 className="size-4" aria-hidden="true" />}
                        >
                          {t('leaves.delete')}
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setConfirmingId(null)}
                          aria-label={t('common.cancel')}
                          title={t('common.cancel')}
                          icon={<X className="size-4" aria-hidden="true" />}
                        />
                      </>
                    ) : (
                      <>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => startEditing(leave)}
                          aria-label={t('leaves.edit')}
                          title={t('leaves.edit')}
                          icon={<Pencil className="size-4" aria-hidden="true" />}
                        />
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                          onClick={() => setConfirmingId(leave.id)}
                          aria-label={t('leaves.delete')}
                          title={t('leaves.delete')}
                          icon={<Trash2 className="size-4" aria-hidden="true" />}
                        />
                      </>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
