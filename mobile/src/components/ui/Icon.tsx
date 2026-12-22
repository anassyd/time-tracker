import { SymbolView } from 'expo-symbols';
import type { SFSymbol } from 'sf-symbols-typescript';
import type { StyleProp, ViewStyle } from 'react-native';

import { type ColorTokens, sizes, useTheme } from '@/theme';

/** App icon set: SF Symbols on iOS, Material Symbols on Android. */
const ICONS = {
  clock: { ios: 'clock.fill', android: 'schedule' },
  calendar: { ios: 'calendar', android: 'calendar_month' },
  history: { ios: 'clock.arrow.circlepath', android: 'history' },
  person: { ios: 'person.crop.circle.fill', android: 'account_circle' },
  coffee: { ios: 'cup.and.saucer.fill', android: 'coffee' },
  play: { ios: 'play.fill', android: 'play_arrow' },
  stop: { ios: 'stop.fill', android: 'stop' },
  location: { ios: 'mappin.and.ellipse', android: 'location_on' },
  warning: { ios: 'exclamationmark.triangle.fill', android: 'warning' },
  check: { ios: 'checkmark.circle.fill', android: 'check_circle' },
  error: { ios: 'exclamationmark.circle.fill', android: 'error' },
  offline: { ios: 'wifi.slash', android: 'cloud_off' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout' },
  camera: { ios: 'camera.fill', android: 'photo_camera' },
  mail: { ios: 'envelope.fill', android: 'mail' },
  badge: { ios: 'person.text.rectangle.fill', android: 'badge' },
  target: { ios: 'target', android: 'track_changes' },
  language: { ios: 'globe', android: 'translate' },
  theme: { ios: 'circle.lefthalf.filled', android: 'contrast' },
  timer: { ios: 'timer', android: 'timer' },
  info: { ios: 'info.circle.fill', android: 'info' },
  eventBusy: { ios: 'calendar.badge.exclamationmark', android: 'event_busy' },
  inbox: { ios: 'tray.fill', android: 'inbox' },
  refresh: { ios: 'arrow.clockwise', android: 'refresh' },
  sun: { ios: 'sun.max.fill', android: 'light_mode' },
  moon: { ios: 'moon.fill', android: 'dark_mode' },
  bolt: { ios: 'bolt.fill', android: 'bolt' },
} as const satisfies Record<string, { ios: SFSymbol; android: string }>;

export type IconName = keyof typeof ICONS;

interface IconProps {
  name: IconName;
  size?: number;
  color?: keyof ColorTokens;
  style?: StyleProp<ViewStyle>;
}

export function Icon({ name, size = sizes.icon, color = 'text', style }: IconProps) {
  const { colors } = useTheme();
  return (
    <SymbolView
      name={ICONS[name]}
      size={size}
      tintColor={colors[color]}
      style={[{ width: size, height: size }, style]}
      accessible={false}
      importantForAccessibility="no"
    />
  );
}
