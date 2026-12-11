import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { tokens } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';

export interface FloatingActionButtonProps {
  label?: string;
  icon: React.ReactNode;
  onPress: () => void;
  accessibilityLabel?: string;
  testID?: string;
}

export function FloatingActionButton({
  label,
  icon,
  onPress,
  accessibilityLabel,
  testID,
}: FloatingActionButtonProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label ?? 'Add'}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.fab,
        {
          backgroundColor: colors.primaryFill,
          borderColor: colors.primary,
          shadowColor: colors.text,
          opacity: pressed ? 0.88 : 1,
        },
      ]}
    >
      {icon}
      {label ? (
        <Text style={[styles.label, { color: colors.onPrimary }]}>{label}</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    minHeight: 56,
    minWidth: 56,
    borderRadius: tokens.radius.pill,
    borderWidth: 1,
    paddingHorizontal: tokens.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.spacing.sm,
    shadowOpacity: tokens.elevation.md.shadowOpacity,
    shadowRadius: tokens.elevation.md.shadowRadius,
    shadowOffset: { width: 0, height: tokens.elevation.md.shadowOffsetY },
    elevation: tokens.elevation.md.elevation,
  },
  label: {
    fontSize: tokens.typography.sizes.body,
    fontWeight: tokens.typography.weights.bold,
  },
});
