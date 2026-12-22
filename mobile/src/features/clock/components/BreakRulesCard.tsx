import type { BreakRule } from '@time-tracker/shared';
import { StyleSheet, View } from 'react-native';

import { AppText, Badge, Card, CardHeader, Skeleton } from '@/components/ui';
import { useLocale, useT } from '@/i18n';
import { formatDuration } from '@/lib/time';
import { sizes, space, useTheme } from '@/theme';

interface BreakRulesCardProps {
  rules: readonly BreakRule[] | undefined;
  isLoading: boolean;
  activeRuleId: string | null;
  isActiveRuleMet: boolean;
}

/** The facility's break rules (spec), as dashboard "Needs attention" rows: coloured start bar + soft pill. */
export function BreakRulesCard({ rules, isLoading, activeRuleId, isActiveRuleMet }: BreakRulesCardProps) {
  const t = useT();
  const locale = useLocale();
  const { colors } = useTheme();

  return (
    <Card>
      <CardHeader>
        <AppText variant="bodyStrong" accessibilityRole="header">
          {t('clock.breakRules')}
        </AppText>
      </CardHeader>
      {isLoading ? (
        <View style={styles.list}>
          <Skeleton width="85%" />
          <Skeleton width="70%" />
        </View>
      ) : !rules || rules.length === 0 ? (
        <AppText variant="small" color="textMuted">
          {t('clock.noBreakRules')}
        </AppText>
      ) : (
        <View style={styles.list}>
          {rules.map((rule) => {
            const isActive = rule.id === activeRuleId;
            const barColor = isActive ? (isActiveRuleMet ? colors.success : colors.warning) : colors.primary;
            return (
              <View key={rule.id} style={[styles.row, { borderStartColor: barColor }]}>
                <View style={styles.flex}>
                  <AppText variant="small" color="text">
                    {t('clock.breakRule', {
                      break: formatDuration(rule.requiredBreakMinutes, locale, t),
                      work: formatDuration(rule.minWorkMinutes, locale, t),
                    })}
                  </AppText>
                </View>
                {isActive ? (
                  <Badge tone={isActiveRuleMet ? 'success' : 'warning'} label={isActiveRuleMet ? t('clock.ruleMet') : t('clock.ruleActive')} />
                ) : null}
              </View>
            );
          })}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderStartWidth: sizes.startBar, paddingStart: space.md, paddingVertical: space.xxs },
  flex: { flex: 1 },
});
