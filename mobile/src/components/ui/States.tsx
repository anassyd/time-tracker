import { StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { isApiError } from '@/lib/api/errors';
import { radius, space, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

interface StateViewProps {
  icon: IconName;
  iconColor: 'primary' | 'accent' | 'warning';
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
}

function StateView({ icon, iconColor, title, body, actionLabel, onAction }: StateViewProps) {
  const { colors } = useTheme();
  const softBg = iconColor === 'primary' ? colors.primarySoft : iconColor === 'accent' ? colors.accentSoft : colors.warningSoft;
  return (
    <View style={styles.container} accessibilityLiveRegion="polite">
      <View style={[styles.iconWrap, { backgroundColor: softBg }]}>
        <Icon name={icon} size={32} color={iconColor} />
      </View>
      <AppText variant="heading" style={styles.center} accessibilityRole="header">
        {title}
      </AppText>
      {body ? (
        <AppText color="textMuted" style={styles.center}>
          {body}
        </AppText>
      ) : null}
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} style={styles.action} /> : null}
    </View>
  );
}

export function EmptyState({ icon = 'inbox', title, body }: { icon?: IconName; title: string; body?: string }) {
  return <StateView icon={icon} iconColor="primary" title={title} body={body} />;
}

/** Maps any error to a translated, user-facing message. */
export function useErrorMessage(): (error: unknown) => string {
  const t = useT();
  return (error) => {
    if (isApiError(error)) {
      if (error.isNetworkError) return t('common.networkError');
      if (error.statusCode === 401) return t('common.sessionExpired');
      if (error.statusCode === 429) return t('auth.rateLimited');
    }
    return t('common.unexpected');
  };
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const t = useT();
  const toMessage = useErrorMessage();
  const isOffline = isApiError(error) && error.isNetworkError;
  return (
    <StateView
      icon={isOffline ? 'offline' : 'error'}
      iconColor={isOffline ? 'warning' : 'accent'}
      title={t('common.errorTitle')}
      body={toMessage(error)}
      actionLabel={t('common.retry')}
      onAction={onRetry}
    />
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', paddingVertical: space.huge, paddingHorizontal: space.xxl, gap: space.md },
  iconWrap: { width: 72, height: 72, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
  center: { textAlign: 'center' },
  action: { marginTop: space.md, alignSelf: 'stretch' },
});
