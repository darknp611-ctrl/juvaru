import React from 'react';
import { Pressable, StyleSheet, Vibration, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { tokens } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';

export interface FloatingActionButtonProps {
  onPress: () => void;
  accessibilityLabel: string;
  testID?: string;
  icon?: React.ReactNode;
}

export function FloatingActionButton({
  onPress,
  accessibilityLabel,
  testID,
  icon,
}: FloatingActionButtonProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.anchor} pointerEvents="box-none">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        testID={testID}
        onPress={() => {
          try {
            Vibration.vibrate(10);
          } catch {
            // Ignore in test environments.
          }
          onPress();
        }}
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: colors.primary,
            borderColor: colors.naples,
            shadowColor: colors.text,
            opacity: pressed ? 0.9 : 1,
          },
        ]}
      >
        {icon ?? <Plus color={colors.onPrimary} size={26} />}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    right: tokens.spacing.lg,
    bottom: tokens.spacing.lg,
    zIndex: 20,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: tokens.elevation.md.shadowOpacity,
    shadowRadius: tokens.elevation.md.shadowRadius,
    shadowOffset: { width: 0, height: tokens.elevation.md.shadowOffsetY },
    elevation: tokens.elevation.md.elevation,
  },
});
