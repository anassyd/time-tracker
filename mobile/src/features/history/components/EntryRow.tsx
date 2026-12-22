import type { EntryStatus, TimeEntry } from '@time-tracker/shared';
import { StyleSheet, View } from 'react-native';

import { AppText, Badge, type BadgeTone, Card, Icon } from '@/components/ui';
import { type TranslationKey, useLocale, useT } from '@/i18n';
import { formatDayShort, formatDuration, formatTime } from '@/lib/time';
import { radius, sizes, space, useTheme } from '@/theme';

const STATUS: Readonly<Record<EntryStatus, { tone: BadgeTone; label: TranslationKey }>> = {
  pending: { tone: 'warning', label: 'history.status.pending' },
  approved: { tone: 'success', label: 'history.status.approved' },
  corrected: { tone: 'violet', label: 'history.status.corrected' },
};

function Stat({ label, value, color }: { label: string; value: string; color?: 'text' | 'primary' | 'warning' }) {
  return (
    <View style={styles.stat}>
      <AppText variant="caption" color="textMuted">
        {label}
      </AppText>
      <AppText variant="bodyStrong" color={color ?? 'text'}>
        {value}
      </AppText>
    </View>
  );
}

export function EntryRow({ entry, showDate }: { entry: TimeEntry; showDate: boolean }) {
  const t = useT();
  const locale = useLocale();
  const { colors } = useTheme();
  const status = STATUS[entry.status];
  const isOpen = entry.clockOut === null;

  return (
    <Card style={styles.card}>
      <View style={styles.top}>
        <View style={styles.flex}>
          {showDate ? (
            <AppText variant="caption" color="textMuted">
              {formatDayShort(entry.workDate, locale)}
            </AppText>
          ) : null}
          <AppText variant="subheading">
            {formatTime(entry.clockIn, locale)} – {entry.clockOut ? formatTime(entry.clockOut, locale) : '…'}
          </AppText>
          <AppText variant="small" color="textMuted" numberOfLines={1}>
            {entry.shift?.location ?? t('history.noShift')}
          </AppText>
        </View>
        <View style={styles.badges}>
          {isOpen ? <Badge tone="primary" label={t('history.inProgress')} /> : <Badge tone={status.tone} label={t(status.label)} />}
          {entry.isLate ? <Badge tone="danger" label={`${t('history.late')} · ${formatDuration(entry.lateMinutes, locale, t)}`} /> : null}
        </View>
      </View>

      <View style={[styles.stats, { borderTopColor: colors.divider }]}>
        <Stat label={t('history.worked')} value={formatDuration(entry.workedMinutes, locale, t)} />
        <Stat label={t('history.breaks')} value={formatDuration(entry.breakMinutes, locale, t)} />
        <Stat
          label={t('history.overtime')}
          value={formatDuration(entry.overtimeMinutes, locale, t)}
          color={entry.overtimeMinutes > 0 ? 'primary' : 'text'}
        />
      </View>

      {entry.correctionNote ? (
        <View style={[styles.note, { backgroundColor: colors.violetSoft, borderStartColor: colors.violet }]}>
          <Icon name="info" size={16} color="violet" />
          <View style={styles.flex}>
            <AppText variant="caption" color="violet">
              {t('history.correctionNote')}
              {entry.correctedByName ? ` · ${entry.correctedByName}` : ''}
            </AppText>
            <AppText variant="small">{entry.correctionNote}</AppText>
          </View>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md },
  top: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1, gap: space.xxs },
  badges: { alignItems: 'flex-end', gap: space.xs },
  stats: { flexDirection: 'row', borderTopWidth: 1, paddingTop: space.md },
  stat: { flex: 1, gap: space.xxs },
  note: { flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radius.md, borderStartWidth: sizes.startBar },
});
