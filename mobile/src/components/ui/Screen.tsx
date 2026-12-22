import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';

import { useDirection } from '@/i18n';
import { space } from '@/theme';

import { AppText } from './AppText';
import { GradientBackground } from './GradientBackground';

interface ScreenProps {
  children: ReactNode;
  edges?: readonly Edge[];
}

/** Screen root: dashboard gradient surface (edge to edge), safe area and the reading direction (instant RTL flip). */
export function Screen({ children, edges = ['top'] }: ScreenProps) {
  const { direction } = useDirection();
  return (
    <View style={styles.root}>
      <GradientBackground />
      <SafeAreaView edges={edges} style={[styles.root, { direction }]}>
        {children}
      </SafeAreaView>
    </View>
  );
}

export function ScreenHeader({ title, subtitle, trailing }: { title: string; subtitle?: string; trailing?: ReactNode }) {
  return (
    <View style={styles.header}>
      <View style={styles.headerText}>
        <AppText variant="title" accessibilityRole="header">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="small" color="textMuted">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingTop: space.md, paddingBottom: space.lg },
  headerText: { flex: 1, gap: space.xxs },
});
