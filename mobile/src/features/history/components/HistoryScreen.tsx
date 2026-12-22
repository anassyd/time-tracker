import { useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, SectionList, StyleSheet, View } from 'react-native';

import { AppText, Badge, Card, EmptyState, ErrorState, ProgressRing, Screen, ScreenHeader, Segmented, SkeletonList } from '@/components/ui';
import { useMe } from '@/features/auth/api/auth.api';
import { useLocale, useT } from '@/i18n';
import { formatDayShort, formatDuration, formatHours, formatRelativeDay } from '@/lib/time';
import { space, useTheme } from '@/theme';

import { useHistory } from '../api/history.api';
import { groupEntries, type HistoryGrouping, type HistorySection } from '../hooks/history-logic';
import { EntryRow } from './EntryRow';

function SectionHeader({ section, weeklyTargetHours }: { section: HistorySection; weeklyTargetHours: number | null }) {
  const t = useT();
  const locale = useLocale();
  const worked = formatDuration(section.workedMinutes, locale, t);

  if (section.grouping === 'day') {
    return (
      <View style={styles.sectionHeader}>
        <AppText variant="bodyStrong" accessibilityRole="header" style={styles.flex}>
          {formatRelativeDay(section.date, locale, t)}
        </AppText>
        <AppText variant="small" color="textMuted">
          {worked}
        </AppText>
      </View>
    );
  }

  const targetMinutes = (weeklyTargetHours ?? 0) * 60;
  const progress = targetMinutes > 0 ? Math.min(1, section.workedMinutes / targetMinutes) : 0;
  const isTargetMet = targetMinutes > 0 && section.workedMinutes >= targetMinutes;

  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(
    targetMinutes > 0 ? section.workedMinutes / targetMinutes : 0,
  );

  return (
    <Card containerStyle={styles.weekCard} style={styles.weekInner}>
      <View style={styles.weekText}>
        <AppText variant="bodyStrong" accessibilityRole="header">
          {t('history.weekOf', { date: formatDayShort(section.date, locale) })}
        </AppText>
        <AppText variant="heading" style={styles.tabular}>
          {weeklyTargetHours !== null ? t('history.weekTarget', { worked, target: formatHours(weeklyTargetHours, locale, t) }) : worked}
        </AppText>
        <AppText variant="caption" color="textMuted">
          {t('history.entries', { count: new Intl.NumberFormat(locale).format(section.data.length) })}
          {section.overtimeMinutes > 0 ? ` · ${t('history.overtime')}: ${formatDuration(section.overtimeMinutes, locale, t)}` : ''}
        </AppText>
        {isTargetMet ? <Badge tone="success" label={t('history.ofTarget', { percent })} /> : null}
      </View>
      {weeklyTargetHours !== null ? (
        <ProgressRing progress={progress} label={percent} accessibilityLabel={t('history.ofTarget', { percent })} />
      ) : null}
    </Card>
  );
}

export function HistoryScreen() {
  const t = useT();
  const { colors } = useTheme();
  const me = useMe();
  const query = useHistory();
  const [grouping, setGrouping] = useState<HistoryGrouping>('day');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const entries = useMemo(() => query.data?.pages.flatMap((p) => p.items) ?? [], [query.data]);
  const sections = useMemo(() => groupEntries(entries, grouping), [entries, grouping]);

  const refresh = async (): Promise<void> => {
    setIsRefreshing(true);
    try {
      await query.refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  const loadMore = (): void => {
    if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
  };

  return (
    <Screen>
      <SectionList
        sections={query.isSuccess ? sections : []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHeader title={t('history.title')} subtitle={t('history.subtitle')} />
            <Segmented
              accessibilityLabel={t('history.title')}
              value={grouping}
              onChange={setGrouping}
              options={[
                { value: 'day', label: t('history.byDay') },
                { value: 'week', label: t('history.byWeek') },
              ]}
            />
          </View>
        }
        renderSectionHeader={({ section }) => (
          <SectionHeader section={section} weeklyTargetHours={me.data?.weeklyTargetHours ?? null} />
        )}
        renderItem={({ item }) => <EntryRow entry={item} showDate={grouping === 'week'} />}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          query.isFetchingNextPage ? (
            <View style={styles.footer} accessibilityLabel={t('history.loadingMore')}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          query.isPending ? (
            <SkeletonList count={4} lines={3} />
          ) : query.isError ? (
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          ) : (
            <EmptyState icon="history" title={t('history.emptyTitle')} body={t('history.emptyBody')} />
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
  header: { gap: space.xs, marginBottom: space.sm },
  flex: { flex: 1 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xl, marginBottom: space.sm },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  weekCard: { marginTop: space.xl, marginBottom: space.md },
  weekInner: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  weekText: { flex: 1, gap: space.xs },
  tabular: { fontVariant: ['tabular-nums'] },
  separator: { height: space.sm },
  footer: { paddingVertical: space.xl },
});
