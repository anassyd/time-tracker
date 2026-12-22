import type { EntryStatus } from '@time-tracker/shared';
import { useT } from '../../i18n/I18nProvider';
import { Badge } from './Badge';
import type { BadgeTone } from './Badge';

/** pending = amber, corrected = violet, approved = emerald (reference soft pills). */
const TONES: Record<EntryStatus, BadgeTone> = { pending: 'warning', corrected: 'info', approved: 'success' };

export function StatusBadge({ status }: { status: EntryStatus }): React.JSX.Element {
  const t = useT();
  switch (status) {
    case 'pending':
      return <Badge tone={TONES.pending}>{t('entries.status.pending')}</Badge>;
    case 'corrected':
      return <Badge tone={TONES.corrected}>{t('entries.status.corrected')}</Badge>;
    case 'approved':
      return <Badge tone={TONES.approved}>{t('entries.status.approved')}</Badge>;
    default: {
      const exhaustive: never = status;
      throw new Error(`Unhandled status: ${String(exhaustive)}`);
    }
  }
}
