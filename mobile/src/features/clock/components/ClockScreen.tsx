import { type ReactNode, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  Badge,
  Banner,
  Button,
  Card,
  ErrorState,
  IconButton,
  MiniBars,
  Screen,
  Skeleton,
} from '@/components/ui';
import { useMe } from '@/features/auth/api/auth.api';
import { useLocale, useT } from '@/i18n';
import { facilityToday, formatDayLong, formatDuration, formatTime, formatTimer, minutesBetween } from '@/lib/time';
import { chartColors, radius, sizes, space, useTheme } from '@/theme';

import { useBreakRules, useOpenEntry, useTodayEntries, useTodayShifts } from '../api/clock.api';
import { computeLiveStats, computeTodayTotals, DEFAULT_DAY_MINUTES, evaluateBreakRules } from '../hooks/clock-logic';
import { useClockActions } from '../hooks/useClockActions';
import { useNow } from '../hooks/useNow';
import { BreakRulesCard } from './BreakRulesCard';
import { ClockButton } from './ClockButton';
import { PlannedVsActual } from './PlannedVsActual';

const OVERTIME_SCALE_MINUTES = 60;

function KpiCard({ label, value, caption, ratio, color }: { label: string; value: string; caption: string; ratio: number; color: string }) {
  return (
    <Card containerStyle={styles.kpi} style={styles.kpiCard}>
      <View accessible accessibilityLabel={`${label}: ${value}. ${caption}`} style={styles.kpiInner}>
        <AppText variant="caption" color="text" numberOfLines={1}>
          {label}
        </AppText>
        <AppText variant="heading" style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </AppText>
        <MiniBars ratio={ratio} color={color} count={7} />
        <AppText variant="caption" color="textMuted" numberOfLines={2}>
          {caption}
        </AppText>
      </View>
    </Card>
  );
}

export function ClockScreen() {
  const t = useT();
  const locale = useLocale();
  const { colors } = useTheme();
  const me = useMe();
  const openEntry = useOpenEntry();
  const todayEntries = useTodayEntries();
  const todayShifts = useTodayShifts();
  const breakRules = useBreakRules();
  const actions = useClockActions();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const entry = openEntry.data ?? null;
  const isClockedIn = entry !== null;
  const now = useNow(isClockedIn);
  const stats = entry ? computeLiveStats(entry, now) : null;
  const isOnBreak = stats?.runningBreakId != null;

  const workedMinutes = stats ? stats.workedMs / 60_000 : 0;
  const breakMinutes = stats ? stats.breakMs / 60_000 : 0;
  const ruleStatus = evaluateBreakRules(breakRules.data ?? [], workedMinutes, breakMinutes);

  // "Actual" side: the open entry, otherwise today's most recent entry (list is newest first).
  const actualEntry = entry ?? todayEntries.data?.[0] ?? null;
  const actualStats = actualEntry ? computeLiveStats(actualEntry, now) : null;
  const plannedShift =
    actualEntry?.shift ?? todayShifts.data?.find((s) => s.status === 'planned') ?? null;

  const totals = computeTodayTotals(todayEntries.data ?? [], entry, now);
  const plannedMinutes = plannedShift ? minutesBetween(plannedShift.plannedStart, plannedShift.plannedEnd) : 0;
  const requiredBreak =
    ruleStatus.rule?.requiredBreakMinutes ??
    (breakRules.data ?? []).reduce((max, r) => Math.max(max, r.requiredBreakMinutes), 0);

  const refresh = async (): Promise<void> => {
    setIsRefreshing(true);
    try {
      await Promise.all([openEntry.refetch(), todayEntries.refetch(), todayShifts.refetch(), breakRules.refetch()]);
    } finally {
      setIsRefreshing(false);
    }
  };

  const name = me.data?.name ?? '';
  const statusLabel = isOnBreak ? t('clock.statusBreak') : isClockedIn ? t('clock.statusWorking') : t('clock.statusOff');
  const statusTone = isOnBreak ? 'warning' : isClockedIn ? 'success' : 'neutral';

  let body: ReactNode;
  if (openEntry.isPending) {
    body = (
      <Card style={styles.hero}>
        <Skeleton width={120} height={22} rounded={radius.full} />
        <Skeleton width={220} height={48} />
        <Skeleton width={sizes.clockButton} height={sizes.clockButton} rounded={radius.full} />
      </Card>
    );
  } else if (openEntry.isError) {
    body = (
      <Card>
        <ErrorState error={openEntry.error} onRetry={() => void openEntry.refetch()} />
      </Card>
    );
  } else {
    body = (
      <>
        <Card style={styles.hero}>
          <View style={styles.timerBlock} accessible accessibilityLabel={`${t('clock.workedToday')} ${formatDuration(workedMinutes, locale, t)}`}>
            <AppText variant="caption" color="textMuted" style={styles.center}>
              {t('clock.workedToday')}
            </AppText>
            <AppText variant="display" style={[styles.center, styles.timer]}>
              {formatTimer(stats?.workedMs ?? 0, locale)}
            </AppText>
            {entry ? (
              <AppText variant="small" color="textMuted" style={styles.center}>
                {t('clock.since', { time: formatTime(entry.clockIn, locale) })}
              </AppText>
            ) : null}
          </View>

          <ClockButton
            isClockedIn={isClockedIn}
            isOnBreak={isOnBreak}
            isPending={actions.isClockPending}
            label={isClockedIn ? t('clock.clockOut') : t('clock.clockIn')}
            hint={isClockedIn ? t('clock.clockOutHint') : t('clock.clockInHint')}
            onPress={() => (isClockedIn ? actions.clockOut(ruleStatus.missingMinutes) : actions.clockIn())}
          />

          {entry && stats ? (
            <View style={[styles.breakRow, { borderStartColor: isOnBreak ? colors.warning : colors.primary, backgroundColor: colors.glassSubtle }]}>
              <View style={styles.breakInfo}>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">{t('clock.breakTitle')}</AppText>
                  <AppText variant="caption" color="textMuted">
                    {t('clock.breakTaken', { duration: formatDuration(breakMinutes, locale, t) })}
                  </AppText>
                </View>
                {isOnBreak && stats.runningBreakMs !== null ? (
                  <View style={styles.breakTimer}>
                    <Badge tone="warning" label={t('clock.breakRunning')} />
                    <AppText variant="mono" color="warning">
                      {formatTimer(stats.runningBreakMs, locale)}
                    </AppText>
                  </View>
                ) : null}
              </View>
              <Button
                label={isOnBreak ? t('clock.endBreak') : t('clock.startBreak')}
                icon={isOnBreak ? 'play' : 'coffee'}
                variant={isOnBreak ? 'primary' : 'secondary'}
                isLoading={actions.isBreakPending}
                onPress={() =>
                  stats.runningBreakId ? actions.endBreak(stats.runningBreakId) : actions.startBreak(entry.id)
                }
              />
            </View>
          ) : null}
        </Card>

        {isClockedIn && ruleStatus.rule && ruleStatus.missingMinutes > 0 ? (
          <Banner
            tone="warning"
            message={t('clock.ruleWarning', {
              work: formatDuration(workedMinutes, locale, t),
              missing: formatDuration(ruleStatus.missingMinutes, locale, t),
            })}
          />
        ) : null}

        <View style={styles.kpiRow}>
          <KpiCard
            label={t('clock.kpiWorked')}
            value={formatDuration(totals.workedMinutes, locale, t)}
            caption={plannedMinutes > 0 ? t('clock.ofPlanned', { planned: formatDuration(plannedMinutes, locale, t) }) : t('clock.noShiftToday')}
            ratio={totals.workedMinutes / (plannedMinutes > 0 ? plannedMinutes : DEFAULT_DAY_MINUTES)}
            color={chartColors.blue}
          />
          <KpiCard
            label={t('clock.kpiBreaks')}
            value={formatDuration(totals.breakMinutes, locale, t)}
            caption={requiredBreak > 0 ? t('clock.ofRequired', { required: formatDuration(requiredBreak, locale, t) }) : t('clock.noBreakRules')}
            ratio={requiredBreak > 0 ? totals.breakMinutes / requiredBreak : 0}
            color={chartColors.violet}
          />
          <KpiCard
            label={t('clock.kpiOvertime')}
            value={formatDuration(totals.overtimeMinutes, locale, t)}
            caption={t('clock.beyondPlan')}
            ratio={totals.overtimeMinutes / OVERTIME_SCALE_MINUTES}
            color={chartColors.blue}
          />
        </View>

        <PlannedVsActual
          shift={plannedShift}
          entry={actualEntry}
          workedMinutes={actualStats ? actualStats.workedMs / 60_000 : 0}
        />

        <BreakRulesCard
          rules={breakRules.data}
          isLoading={breakRules.isPending}
          activeRuleId={isClockedIn ? (ruleStatus.rule?.id ?? null) : null}
          isActiveRuleMet={ruleStatus.missingMinutes === 0}
        />
      </>
    );
  }

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void refresh()} tintColor={colors.primary} colors={[colors.primary]} />}
      >
        <View style={styles.header}>
          {name ? <Avatar name={name} imageUrl={me.data?.avatarUrl} status={isOnBreak ? 'break' : isClockedIn ? 'online' : null} /> : null}
          <View style={styles.flex}>
            <AppText variant="small" color="textMuted">
              {t('common.welcome')}
            </AppText>
            <AppText variant="heading" accessibilityRole="header" numberOfLines={1}>
              {name || t('tabs.clock')}
            </AppText>
          </View>
          <IconButton icon="refresh" accessibilityLabel={t('common.refresh')} isBusy={isRefreshing} onPress={() => void refresh()} />
        </View>
        <View style={styles.subHeader}>
          <AppText variant="small" color="textMuted" style={styles.flex}>
            {formatDayLong(facilityToday(), locale)}
          </AppText>
          <Badge tone={statusTone} label={statusLabel} />
        </View>
        {body}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.xl, gap: space.lg, paddingBottom: space.huge },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingTop: space.sm },
  subHeader: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: -space.xs },
  flex: { flex: 1 },
  hero: { alignItems: 'center', gap: space.md, paddingVertical: space.xxl },
  timerBlock: { alignItems: 'center', gap: space.xs },
  timer: { letterSpacing: 1 },
  center: { textAlign: 'center' },
  breakRow: {
    alignSelf: 'stretch',
    borderRadius: radius.md,
    borderStartWidth: sizes.startBar,
    padding: space.md,
    gap: space.md,
  },
  breakInfo: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  breakTimer: { alignItems: 'flex-end', gap: space.xs },
  kpiRow: { flexDirection: 'row', gap: space.sm },
  kpi: { flex: 1 },
  kpiCard: { padding: space.md },
  kpiInner: { gap: space.xs + 2 },
  kpiValue: { fontVariant: ['tabular-nums'] },
});
