import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { avatarGradients, font, radius, sizes, useTheme } from '@/theme';

import { AppText } from './AppText';

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

function hashOf(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  return hash;
}

interface AvatarProps {
  name: string;
  size?: number;
  imageUrl?: string | null;
  status?: 'online' | 'break' | null;
}

/** Initials in a stable pastel gradient circle with an optional presence dot (dashboard PersonAvatar). */
export function Avatar({ name, size = sizes.avatarSm, imageUrl, status }: AvatarProps) {
  const { colors } = useTheme();
  const [from, to, ink] = avatarGradients[hashOf(name) % avatarGradients.length] ?? avatarGradients[0];
  const dot = Math.max(sizes.statusDot, Math.round(size * 0.24));

  return (
    <View style={{ width: size, height: size }} accessible={false}>
      <View style={[styles.ring, { width: size, height: size, borderColor: colors.glassBorder }]}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        ) : (
          <LinearGradient colors={[from, to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.center]}>
            <AppText style={[styles.initials, { color: ink, fontSize: Math.round(size * 0.36) }]}>{initialsOf(name)}</AppText>
          </LinearGradient>
        )}
      </View>
      {status ? (
        <View
          style={[
            styles.dot,
            {
              width: dot,
              height: dot,
              backgroundColor: status === 'online' ? colors.online : colors.onBreak,
              borderColor: colors.dotRing,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { borderRadius: radius.full, borderWidth: 2, overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontWeight: font.weight.semibold, textAlign: 'center' },
  dot: { position: 'absolute', bottom: -1, end: -1, borderRadius: radius.full, borderWidth: 2 },
});
