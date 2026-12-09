import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { tokens } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';

export interface AvatarProps {
  name: string;
  size?: number;
  testID?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function hashName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i += 1) {
    h = (h * 31 + name.charCodeAt(i)) >>> 0;
  }
  return h % 4;
}

export function Avatar({ name, size = 40, testID }: AvatarProps) {
  const { colors } = useTheme();
  const slot = hashName(name);
  const bg =
    slot === 0
      ? colors.avatarBg1
      : slot === 1
      ? colors.avatarBg2
      : slot === 2
      ? colors.avatarBg3
      : colors.avatarBg4;
  const fg =
    slot === 0
      ? colors.avatarFg1
      : slot === 1
      ? colors.avatarFg2
      : slot === 2
      ? colors.avatarFg3
      : colors.avatarFg4;

  return (
    <View
      testID={testID}
      accessibilityLabel={name}
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
          borderColor: colors.surface,
        },
      ]}
    >
      <Text style={[styles.initials, { color: fg }]}>
        {getInitials(name)}
      </Text>
    </View>
  );
}

export interface AvatarStackProps {
  names: string[];
  maxVisible?: number;
  size?: number;
  testID?: string;
}

export function AvatarStack({ names, maxVisible = 4, size = 34, testID }: AvatarStackProps) {
  const { colors } = useTheme();
  const visible = names.slice(0, maxVisible);
  const extra = Math.max(0, names.length - visible.length);

  return (
    <View testID={testID} style={styles.stackRow}>
      {visible.map((n, idx) => (
        <View
          key={`${n}-${idx}`}
          style={{ marginLeft: idx === 0 ? 0 : -Math.round(size * 0.28) }}
        >
          <Avatar name={n} size={size} />
        </View>
      ))}
      {extra > 0 ? (
        <View
          style={[
            styles.circle,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              marginLeft: -Math.round(size * 0.28),
              backgroundColor: colors.surfaceSubtle,
              borderColor: colors.surface,
            },
          ]}
        >
          <Text style={[styles.initials, { color: colors.text }]}>+{extra}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  initials: {
    fontSize: tokens.typography.sizes.caption,
    fontWeight: tokens.typography.weights.bold,
  },
  stackRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
