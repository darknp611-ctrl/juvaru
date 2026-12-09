import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  Vibration,
  View,
  type ViewStyle,
} from 'react-native';
import { tokens } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  disabledReason?: string;
  haptic?: boolean;
  testID?: string;
  accessibilityLabel?: string;
  icon?: React.ReactNode;
  style?: ViewStyle;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  disabledReason,
  haptic = true,
  testID,
  accessibilityLabel,
  icon,
  style,
}: ButtonProps) {
  const { colors } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => setReduceMotion(Boolean(v)))
      .catch(() => {});
  }, []);

  const bg = disabled
    ? colors.disabledBg
    : variant === 'primary'
    ? colors.primary
    : 'transparent';

  const fg = disabled
    ? colors.disabledText
    : variant === 'primary'
    ? colors.onPrimary
    : variant === 'secondary'
    ? colors.primary
    : colors.textMuted;

  const borderColor = disabled
    ? colors.border
    : variant === 'primary'
    ? colors.primary
    : variant === 'secondary'
    ? colors.primary
    : 'transparent';

  const animateTo = (value: number) => {
    if (reduceMotion) return;
    Animated.spring(scale, {
      toValue: value,
      useNativeDriver: true,
      speed: 28,
      bounciness: 4,
    }).start();
  };

  return (
    <View style={style}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityHint={disabled && disabledReason ? disabledReason : undefined}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPressIn={() => animateTo(0.97)}
          onPressOut={() => animateTo(1)}
          onPress={() => {
            if (haptic && !disabled) {
              try {
                Vibration.vibrate(8);
              } catch {
                // Ignore vibration failures in headless/web test environments.
              }
            }
            onPress();
          }}
          testID={testID}
          style={({ pressed }) => [
            styles.base,
            {
              backgroundColor: bg,
              borderColor,
              opacity: !disabled && pressed ? 0.88 : 1,
            },
          ]}
        >
          {icon}
          <Text
            numberOfLines={2}
            style={[
              styles.text,
              { color: fg, marginLeft: icon ? tokens.spacing.sm : 0 },
            ]}
          >
            {label}
          </Text>
        </Pressable>
      </Animated.View>
      {disabled && disabledReason ? (
        <Text
          testID={testID ? `${testID}-reason` : undefined}
          style={[styles.reason, { color: colors.eugenia }]}
        >
          {disabledReason}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: tokens.spacing.lg,
    paddingVertical: tokens.spacing.md,
    borderRadius: tokens.radius.sm,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: tokens.typography.sizes.body,
    fontWeight: tokens.typography.weights.semibold,
    textAlign: 'center',
  },
  reason: {
    fontSize: tokens.typography.sizes.caption,
    marginTop: tokens.spacing.xs,
    fontWeight: tokens.typography.weights.medium,
  },
});
