import { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { useDirection } from '@/i18n';
import { radius, shadows, space, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

export type ToastTone = 'success' | 'error' | 'info';

interface ToastState {
  message: string | null;
  tone: ToastTone;
  id: number;
  show: (message: string, tone?: ToastTone) => void;
  hide: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  message: null,
  tone: 'info',
  id: 0,
  show: (message, tone = 'info') => set((s) => ({ message, tone, id: s.id + 1 })),
  hide: () => set({ message: null }),
}));

export function showToast(message: string, tone: ToastTone = 'info'): void {
  useToastStore.getState().show(message, tone);
}

const TOAST_MS = 3200;

/** Lightweight in-app toast host (no extra dependency). */
export function ToastHost() {
  const { message, tone, id, hide } = useToastStore();
  const { colors } = useTheme();
  const { direction } = useDirection();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!message) return;
    AccessibilityInfo.announceForAccessibility(message);
    const timer = setTimeout(hide, TOAST_MS);
    return () => clearTimeout(timer);
  }, [message, id, hide]);

  if (!message) return null;
  const color = tone === 'success' ? 'success' : tone === 'error' ? 'accent' : 'primary';

  return (
    <View pointerEvents="none" style={[styles.host, { top: insets.top + space.sm, direction }]}>
      <Animated.View
        key={id}
        entering={FadeInUp}
        exiting={FadeOutUp}
        style={[styles.toast, { backgroundColor: colors.glassStrong, borderColor: colors.glassBorder }]}
      >
        <Icon name={tone === 'success' ? 'check' : tone === 'error' ? 'error' : 'info'} color={color} />
        <AppText variant="bodyStrong" style={styles.text}>
          {message}
        </AppText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', start: space.lg, end: space.lg, alignItems: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.full,
    borderWidth: 1,
    boxShadow: shadows.card(0.18),
    maxWidth: '100%',
  },
  text: { flexShrink: 1 },
});
