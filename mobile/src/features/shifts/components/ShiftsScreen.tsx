import type { Shift } from '@time-tracker/shared';
import { useMemo, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, View } from 'react-native';

import { AppText, Badge, Card, EmptyState, ErrorState, Icon, IconButton, Screen, ScreenHeader, SkeletonList } from '@/components/ui';
import { useLocale, useT } from '@/i18n';
import { formatDuration, formatRelativeDay, formatTime, minutesBetween, toFacilityDate } from '@/lib/time';
import { radius, sizes, space, useTheme } from '@/theme';

import { useUpcomingShifts } from '../api/shifts.api';

interface ShiftSection {
  date: string;
  data: Shift[];
}

function groupByDay(shifts: readonly Shift[]): ShiftSection[] {
  const map = new Map<string, Shift[]>();
  for (const shift of shifts) {
    const day = toFacilityDate(new Date(shift.plannedStart));
    const list = map.get(day);
    if (list) list.push(shift);
    else map.set(day, [shift]);
  }
  return [...map.entries()].map(([date, data]) => ({ date, data }));
}

function ShiftRow({ shift }: { shift: Shift }) {
  const t = useT();
  const locale = useLocale();
  const { colors } = useTheme();
  const isCancelled = shift.status === 'cancelled';
  const duration = formatDuration(minutesBetween(shift.plannedStart, shift.plannedEnd), locale, t);

  return (
    <Card style={[styles.row, isCancelled && styles.cancelled]}>
      <View style={[styles.accent, { backgroundColor: isCancelled ? colors.accent : colors.primary }]} />
      <View style={styles.rowBody}>
        <View style={styles.rowTop}>
          <AppText
            variant="bodyStrong"
            color={isCancelled ? 'textMuted' : 'text'}
            style={isCancelled ? styles.strike : undefined}
          >
            {formatTime(shift.plannedStart, locale)} – {formatTime(shift.plannedEnd, locale)}
          </AppText>
          <Badge tone={isCancelled ? 'danger' : 'primary'} label={isCancelled ? t('shifts.cancelled') : t('shifts.planned')} />
        </View>
        <View style={styles.meta}>
          <View style={styles.inline}>
            <Icon name="location" size={14} color="textMuted" />
            <AppText variant="small" color="textMuted">
              {shift.location}
            </AppText>
          </View>
          <View style={styles.inline}>
            <Icon name="timer" size={14} color="textMuted" />
            <AppText variant="small" color="textMuted">
              {t('shifts.duration', { duration })}
            </AppText>
          </View>
        </View>
      </View>
    </Card>
  );
}

export function ShiftsScreen() {
  const t = useT();
  const locale = useLocale();
  const { colors } = useTheme();
  const query = useUpcomingShifts();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const sections = useMemo(() => groupByDay(query.data ?? []), [query.data]);

  const refresh = async (): Promise<void> => {
    setIsRefreshing(true);
    try {
      await query.refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  const header = (
    <ScreenHeader
      title={t('shifts.title')}
      subtitle={t('shifts.subtitle')}
      trailing={<IconButton icon="refresh" accessibilityLabel={t('common.refresh')} isBusy={isRefreshing} onPress={() => void refresh()} />}
    />
  );

  return (
    <Screen>
      <SectionList
        sections={query.isSuccess ? sections : []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={header}
        renderSectionHeader={({ section }) => (
          <AppText variant="bodyStrong" color="textMuted" style={styles.sectionHeader} accessibilityRole="header">
            {formatRelativeDay(section.date, locale, t)}
          </AppText>
        )}
        renderItem={({ item }) => <ShiftRow shift={item} />}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          query.isPending ? (
            <SkeletonList count={4} lines={2} />
          ) : query.isError ? (
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          ) : (
            <EmptyState icon="calendar" title={t('shifts.emptyTitle')} body={t('shifts.emptyBody')} />
          )
        }
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={() => void refresh()} tintColor={colors.primary} colors={[colors.primary]} />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.xl, paddingBottom: space.huge },
  sectionHeader: { marginTop: space.lg, marginBottom: space.sm, paddingHorizontal: space.xs },
  separator: { height: space.sm },
  row: { flexDirection: 'row', padding: 0 },
  cancelled: { opacity: 0.75 },
  accent: { width: sizes.startBar, borderRadius: radius.full, marginVertical: space.lg, marginStart: space.lg },
  rowBody: { flex: 1, paddingVertical: space.lg, paddingHorizontal: space.md, gap: space.sm },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  strike: { textDecorationLine: 'line-through' },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: space.lg },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
