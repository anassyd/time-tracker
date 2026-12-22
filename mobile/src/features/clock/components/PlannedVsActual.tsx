import type { Shift, TimeEntry } from '@time-tracker/shared';
import { StyleSheet, View } from 'react-native';

import { AppText, Badge, Card, Icon } from '@/components/ui';
import { useLocale, useT } from '@/i18n';
import { formatDuration, formatTime, minutesBetween } from '@/lib/time';
import { radius, sizes, space, useTheme } from '@/theme';

interface PlannedVsActualProps {
  shift: Pick<Shift, 'plannedStart' | 'plannedEnd' | 'location'> | null;
  entry: TimeEntry | null;
  workedMinutes: number;
}

/** Today's planned shift and the actual times, side by side as two glass halves (spec). */
export function PlannedVsActual({ shift, entry, workedMinutes }: PlannedVsActualProps) {
  const t = useT();
  const locale = useLocale();
  const { colors } = useTheme();

  return (
    <View style={styles.wrap}>
      <AppText variant="bodyStrong" accessibilityRole="header">
        {t('clock.todayTitle')}
      </AppText>
      <View style={styles.columns}>
        <Card containerStyle={styles.flex}>
          <View accessible accessibilityLabel={t('clock.planned')} style={styles.column}>
            <View style={styles.kicker}>
              <View style={[styles.dot, { backgroundColor: colors.primary }]} />
              <AppText variant="caption" color="textMuted">
                {t('clock.planned')}
              </AppText>
            </View>
            {shift ? (
              <>
                <AppText variant="bodyStrong" style={styles.times}>
                  {formatTime(shift.plannedStart, locale)} – {formatTime(shift.plannedEnd, locale)}
                </AppText>
                <AppText variant="small" color="textMuted">
                  {formatDuration(minutesBetween(shift.plannedStart, shift.plannedEnd), locale, t)}
                </AppText>
                <View style={styles.inline}>
                  <Icon name="location" size={13} color="textMuted" />
                  <AppText variant="caption" color="textMuted" style={styles.flex} numberOfLines={1}>
                    {shift.location}
                  </AppText>
                </View>
              </>
            ) : (
              <AppText variant="small" color="textMuted">
                {t('clock.noShiftToday')}
              </AppText>
            )}
          </View>
        </Card>

        <Card containerStyle={styles.flex}>
          <View accessible accessibilityLabel={t('clock.actual')} style={styles.column}>
            <View style={styles.kicker}>
              <View style={[styles.dot, { backgroundColor: colors.violet }]} />
              <AppText variant="caption" color="textMuted">
                {t('clock.actual')}
              </AppText>
            </View>
            {entry ? (
              <>
                <AppText variant="bodyStrong" style={styles.times}>
                  {formatTime(entry.clockIn, locale)} – {entry.clockOut ? formatTime(entry.clockOut, locale) : '…'}
                </AppText>
                <AppText variant="small" color="textMuted">
                  {formatDuration(workedMinutes, locale, t)}
                  {entry.clockOut ? '' : ` · ${t('clock.inProgress')}`}
                </AppText>
                {entry.shift ? (
                  <Badge
                    tone={entry.isLate ? 'danger' : 'success'}
                    label={entry.isLate ? t('clock.late', { duration: formatDuration(entry.lateMinutes, locale, t) }) : t('clock.onTime')}
                  />
                ) : null}
              </>
            ) : (
              <AppText variant="small" color="textMuted">
                {t('clock.notStarted')}
              </AppText>
            )}
          </View>
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  columns: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1 },
  column: { gap: space.xs + 2 },
  kicker: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  dot: { width: sizes.badgeDot + 2, height: sizes.badgeDot + 2, borderRadius: radius.full },
  times: { fontVariant: ['tabular-nums'] },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
