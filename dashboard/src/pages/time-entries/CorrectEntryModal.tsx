import { useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { correctTimeEntrySchema } from '@time-tracker/shared';
import type { CorrectTimeEntryInput, TimeEntry } from '@time-tracker/shared';
import { useI18n } from '../../i18n/I18nProvider';
import { useCorrectEntry } from '../../features/time-entries/api';
import { dateTimeLocalToIso, toDateTimeLocal } from '../../lib/time';
import { apiFieldErrors } from '../../lib/api/fieldErrors';
import type { FieldErrors } from '../../lib/api/fieldErrors';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { InputField, TextareaField } from '../../components/ui/Input';

const FIELDS = ['clockIn', 'clockOut', 'correctionNote'] as const;
type Field = (typeof FIELDS)[number];
const FORM_ID = 'correct-entry-form';

/** Correct clock-in/out (entered in Cairo time, sent as ISO UTC) with a mandatory note (G-07). */
export function CorrectEntryModal({ entry, onClose }: { entry: TimeEntry; onClose: () => void }): React.JSX.Element {
  const { t, format, errorMessage } = useI18n();
  const correct = useCorrectEntry();
  const [clockIn, setClockIn] = useState(() => toDateTimeLocal(entry.clockIn));
  const [clockOut, setClockOut] = useState(() => (entry.clockOut ? toDateTimeLocal(entry.clockOut) : ''));
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<FieldErrors<Field>>({});

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const clockInIso = dateTimeLocalToIso(clockIn);
    const clockOutIso = clockOut ? dateTimeLocalToIso(clockOut) : null;
    const nextErrors: FieldErrors<Field> = {};
    if (!clockInIso) nextErrors.clockIn = t('correct.clockInRequired');

    const input: CorrectTimeEntryInput = { correctionNote: note.trim() };
    // A side counts as changed only when its field differs from the value the form opened with
    // (the input has minute precision, so comparing against the stored instant would always differ).
    if (clockInIso && clockIn !== toDateTimeLocal(entry.clockIn)) input.clockIn = clockInIso;
    if (clockOutIso && clockOut !== (entry.clockOut ? toDateTimeLocal(entry.clockOut) : '')) input.clockOut = clockOutIso;
    // Validate the order against the effective values, even when only one side changed. An unchanged
    // side keeps its exact stored time (the minute-precision input would collapse a short entry).
    const effectiveIn = input.clockIn ?? (clockInIso ? entry.clockIn : null);
    const effectiveOut = input.clockOut ?? (clockOutIso ? entry.clockOut : null);
    if (effectiveIn && effectiveOut && Date.parse(effectiveOut) <= Date.parse(effectiveIn)) {
      nextErrors.clockOut = t('correct.orderError');
    }
    const parsed = correctTimeEntrySchema.safeParse(input);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path[issue.path.length - 1];
        if (key === 'correctionNote') nextErrors.correctionNote = t('correct.noteRequired');
        else if (key === 'clockOut') nextErrors.clockOut = t('correct.orderError');
        else if (key === 'clockIn') nextErrors.clockIn = t('correct.clockInRequired');
      }
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !parsed.success) return;

    try {
      await correct.mutateAsync({ id: entry.id, input: parsed.data });
      toast.success(t('correct.success'));
      onClose();
    } catch (error: unknown) {
      setErrors(apiFieldErrors(error, FIELDS));
      toast.error(errorMessage(error));
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={t('correct.title')}
      subtitle={t('correct.subtitle', { name: entry.employeeName, date: format.date(entry.workDate, 'long') })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={FORM_ID} isLoading={correct.isPending}>
            {correct.isPending ? t('common.saving') : t('correct.submit')}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField
            label={t('correct.clockIn')}
            type="datetime-local"
            required
            value={clockIn}
            error={errors.clockIn}
            onChange={(event) => setClockIn(event.target.value)}
          />
          <InputField
            label={t('correct.clockOut')}
            type="datetime-local"
            value={clockOut}
            error={errors.clockOut}
            hint={entry.clockOut ? undefined : t('correct.clockOutHint')}
            onChange={(event) => setClockOut(event.target.value)}
          />
        </div>
        <TextareaField
          label={t('correct.note')}
          required
          maxLength={500}
          value={note}
          error={errors.correctionNote}
          hint={t('correct.noteHint')}
          onChange={(event) => setNote(event.target.value)}
        />
      </form>
    </Modal>
  );
}
