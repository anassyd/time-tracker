import * as Haptics from 'expo-haptics';
import { Alert } from 'react-native';

import { showToast } from '@/components/ui';
import { type TranslationKey, useLocale, useT } from '@/i18n';
import { isApiError } from '@/lib/api/errors';
import { formatDuration } from '@/lib/time';

import { useClockIn, useClockOut, useEndBreak, useStartBreak } from '../api/clock.api';

const DOMAIN_MESSAGES: Readonly<Partial<Record<string, TranslationKey>>> = {
  ENTRY_ALREADY_OPEN: 'clock.errors.ENTRY_ALREADY_OPEN',
  NO_OPEN_ENTRY: 'clock.errors.NO_OPEN_ENTRY',
  BREAK_ALREADY_RUNNING: 'clock.errors.BREAK_ALREADY_RUNNING',
  BREAK_NOT_RUNNING: 'clock.errors.BREAK_NOT_RUNNING',
};

function haptic(kind: 'impact' | 'success' | 'error'): void {
  // Haptics are best-effort (unsupported devices reject); never block the action on them.
  const run =
    kind === 'impact'
      ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
      : Haptics.notificationAsync(
          kind === 'success' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error,
        );
  run.catch(() => undefined);
}

/** Clock/break actions with haptics, toasts, error mapping and the break-rule confirmation. */
export function useClockActions() {
  const t = useT();
  const locale = useLocale();
  const clockInMutation = useClockIn();
  const clockOutMutation = useClockOut();
  const startBreakMutation = useStartBreak();
  const endBreakMutation = useEndBreak();

  const onError = (error: unknown): void => {
    haptic('error');
    if (isApiError(error)) {
      const key = DOMAIN_MESSAGES[error.code];
      if (key) {
        // The server state differs from what we showed; the queries were refetched in onSettled.
        showToast(t(key), 'info');
        return;
      }
      if (error.isNetworkError) {
        showToast(t('common.networkError'), 'error');
        return;
      }
    }
    showToast(t('common.unexpected'), 'error');
  };

  const clockIn = (): void => {
    haptic('impact');
    clockInMutation.mutate(undefined, {
      onSuccess: () => {
        haptic('success');
        showToast(t('clock.clockedIn'), 'success');
      },
      onError,
    });
  };

  const doClockOut = (): void => {
    clockOutMutation.mutate(undefined, {
      onSuccess: () => {
        haptic('success');
        showToast(t('clock.clockedOut'), 'success');
      },
      onError,
    });
  };

  /** Warns first when a break rule isn't met (the missing minutes will be deducted, G-04). */
  const clockOut = (missingBreakMinutes: number): void => {
    haptic('impact');
    if (missingBreakMinutes <= 0) {
      doClockOut();
      return;
    }
    Alert.alert(
      t('clock.confirmClockOutTitle'),
      t('clock.confirmClockOutMessage', { missing: formatDuration(missingBreakMinutes, locale, t) }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('clock.confirmClockOut'), style: 'destructive', onPress: doClockOut },
      ],
    );
  };

  const startBreak = (entryId: string): void => {
    haptic('impact');
    startBreakMutation.mutate(entryId, { onError });
  };

  const endBreak = (breakId: string): void => {
    haptic('impact');
    endBreakMutation.mutate(breakId, { onError });
  };

  return {
    clockIn,
    clockOut,
    startBreak,
    endBreak,
    isClockPending: clockInMutation.isPending || clockOutMutation.isPending,
    isBreakPending: startBreakMutation.isPending || endBreakMutation.isPending,
  };
}
