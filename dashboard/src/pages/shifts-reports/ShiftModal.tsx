import { useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { Ban } from 'lucide-react';
import { createShiftSchema, updateShiftSchema } from '@time-tracker/shared';
import type { Shift, UpdateShiftInput } from '@time-tracker/shared';
import type { TranslationKey } from '../../i18n/en';
import { useI18n } from '../../i18n/I18nProvider';
import { useCreateShift, useUpdateShift } from '../../features/shifts/api';
import type { Employee } from '../../features/employees/useEmployees';
import { addDays, zonedDate, zonedTime, zonedToIso } from '../../lib/time';
import { apiFieldErrors } from '../../lib/api/fieldErrors';
import type { FieldErrors } from '../../lib/api/fieldErrors';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { CONTROL_CLASS, InputField, SelectField } from '../../components/ui/Input';

/** Location presets (seed locations). Stored values stay English; labels are translated. */
const LOCATION_PRESETS: ReadonlyArray<{ value: string; labelKey: TranslationKey }> = [
  { value: 'Main Branch', labelKey: 'shifts.location.main' },
  { value: 'Warehouse', labelKey: 'shifts.location.warehouse' },
  { value: 'Downtown Store', labelKey: 'shifts.location.downtown' },
];

const FIELDS = ['userId', 'plannedStart', 'plannedEnd', 'location'] as const;
type Field = (typeof FIELDS)[number];
const FORM_ID = 'shift-form';

export type ShiftModalState =
  | { readonly mode: 'create'; readonly userId: string; readonly date: string }
  | { readonly mode: 'edit'; readonly shift: Shift };

export function ShiftModal({
  state,
  employees,
  onClose,
}: {
  state: ShiftModalState;
  employees: readonly Employee[];
  onClose: () => void;
}): React.JSX.Element {
  const { t, format, errorMessage } = useI18n();
  const createShift = useCreateShift();
  const updateShift = useUpdateShift();
  const shift = state.mode === 'edit' ? state.shift : null;

  const [userId, setUserId] = useState(state.mode === 'edit' ? state.shift.userId : state.userId);
  const [date, setDate] = useState(shift ? zonedDate(shift.plannedStart) : state.mode === 'create' ? state.date : '');
  const [start, setStart] = useState(shift ? zonedTime(shift.plannedStart) : '09:00');
  const [end, setEnd] = useState(shift ? zonedTime(shift.plannedEnd) : '17:00');
  const [location, setLocation] = useState(shift?.location ?? LOCATION_PRESETS[0]?.value ?? '');
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [isConfirmingCancel, setIsConfirmingCancel] = useState(false);

  const isOvernight = Boolean(start && end && end <= start);
  const isSaving = createShift.isPending || updateShift.isPending;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!date || !start || !end) {
      setErrors({ plannedEnd: t('shifts.validation') });
      return;
    }
    const plannedStart = zonedToIso(date, start);
    const plannedEnd = zonedToIso(isOvernight ? addDays(date, 1) : date, end);
    const payload = { userId, plannedStart, plannedEnd, location: location.trim() };

    const parsed = createShiftSchema.safeParse(payload);
    if (!parsed.success) {
      const next: FieldErrors<Field> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[issue.path.length - 1];
        if (key === 'userId') next.userId = t('shifts.employeeRequired');
        else if (key === 'location') next.location = t('shifts.locationRequired');
        else next.plannedEnd = t('shifts.validation');
      }
      setErrors(next);
      return;
    }
    setErrors({});

    try {
      if (shift) {
        const changes: UpdateShiftInput = {};
        if (parsed.data.userId !== shift.userId) changes.userId = parsed.data.userId;
        if (parsed.data.plannedStart !== new Date(shift.plannedStart).toISOString()) changes.plannedStart = parsed.data.plannedStart;
        if (parsed.data.plannedEnd !== new Date(shift.plannedEnd).toISOString()) changes.plannedEnd = parsed.data.plannedEnd;
        if (parsed.data.location !== shift.location) changes.location = parsed.data.location;
        if (Object.keys(changes).length === 0) {
          onClose();
          return;
        }
        // Send both times together so the server can check their order.
        if (changes.plannedStart || changes.plannedEnd) {
          changes.plannedStart = parsed.data.plannedStart;
          changes.plannedEnd = parsed.data.plannedEnd;
        }
        const input = updateShiftSchema.parse(changes);
        await updateShift.mutateAsync({ id: shift.id, input });
        toast.success(t('shifts.updated'));
      } else {
        await createShift.mutateAsync(parsed.data);
        toast.success(t('shifts.created'));
      }
      onClose();
    } catch (error: unknown) {
      setErrors(apiFieldErrors(error, FIELDS));
      toast.error(errorMessage(error));
    }
  };

  const handleCancelShift = async (): Promise<void> => {
    if (!shift) return;
    try {
      await updateShift.mutateAsync({ id: shift.id, input: { status: 'cancelled' } });
      toast.success(t('shifts.cancelled'));
      onClose();
    } catch (error: unknown) {
      toast.error(errorMessage(error));
    }
  };

  const isKnownPreset = LOCATION_PRESETS.some((preset) => preset.value === location);

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={shift ? t('shifts.modal.edit') : t('shifts.modal.create')}
      subtitle={date ? format.date(date, 'long') : undefined}
      footer={
        isConfirmingCancel ? (
          <>
            <p className="me-auto self-center text-sm text-slate-600 dark:text-slate-300">{t('shifts.cancelConfirm')}</p>
            <Button variant="secondary" onClick={() => setIsConfirmingCancel(false)}>
              {t('shifts.keep')}
            </Button>
            <Button variant="danger" isLoading={updateShift.isPending} onClick={() => void handleCancelShift()}>
              {t('shifts.cancelShift')}
            </Button>
          </>
        ) : (
          <>
            {shift ? (
              <Button
                variant="ghost"
                className="me-auto text-accent-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                icon={<Ban className="size-4" aria-hidden="true" />}
                onClick={() => setIsConfirmingCancel(true)}
              >
                {t('shifts.cancelShift')}
              </Button>
            ) : null}
            <Button variant="secondary" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" form={FORM_ID} isLoading={isSaving}>
              {isSaving ? t('common.saving') : t('common.save')}
            </Button>
          </>
        )
      }
    >
      <form id={FORM_ID} noValidate onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
        <SelectField
          label={t('shifts.field.employee')}
          value={userId}
          error={errors.userId}
          onChange={(event) => setUserId(event.target.value)}
        >
          {employees.map((employee) => (
            <option key={employee.id} value={employee.id}>
              {employee.name}
            </option>
          ))}
        </SelectField>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <InputField label={t('shifts.field.date')} type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          <InputField label={t('shifts.field.start')} type="time" required value={start} onChange={(e) => setStart(e.target.value)} />
          <InputField
            label={t('shifts.field.end')}
            type="time"
            required
            value={end}
            error={errors.plannedEnd ?? errors.plannedStart}
            hint={isOvernight ? t('shifts.field.overnight') : undefined}
            onChange={(e) => setEnd(e.target.value)}
          />
        </div>
        <div>
          <SelectField
            label={t('shifts.field.location')}
            value={isKnownPreset ? location : '__custom'}
            error={errors.location}
            onChange={(event) => setLocation(event.target.value === '__custom' ? '' : event.target.value)}
          >
            {LOCATION_PRESETS.map((preset) => (
              <option key={preset.value} value={preset.value}>
                {t(preset.labelKey)}
              </option>
            ))}
            <option value="__custom">{t('reports.range.custom')}</option>
          </SelectField>
          {!isKnownPreset ? (
            <input
              aria-label={t('shifts.field.location')}
              className={`${CONTROL_CLASS} mt-2`}
              value={location}
              maxLength={120}
              onChange={(event) => setLocation(event.target.value)}
            />
          ) : null}
        </div>
      </form>
    </Modal>
  );
}

/** Translated label for a stored location (presets), falling back to the stored text. */
export function useLocationLabel(): (location: string) => string {
  const { t } = useI18n();
  return (location) => {
    const preset = LOCATION_PRESETS.find((p) => p.value === location);
    return preset ? t(preset.labelKey) : location;
  };
}
