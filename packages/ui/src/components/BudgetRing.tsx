import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { tokens } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';

export interface BudgetRingProps {
  ratio: number;
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
  testID?: string;
}

export function BudgetRing({
  ratio,
  size = 80,
  strokeWidth = 9,
  centerLabel,
  testID,
}: BudgetRingProps) {
  const { colors } = useTheme();
  const clamped = Math.max(0, Math.min(1, ratio));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);
  const pct = Math.round(Math.max(0, ratio) * 100);

  const ringColor =
    ratio >= 1 ? colors.eugenia : ratio >= 0.8 ? colors.ochreSolid : colors.primary;

  return (
    <View
      testID={testID}
      accessibilityLabel={`Budget progress ${pct}%`}
      style={[styles.wrap, { width: size, height: size }]}
    >
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.surfaceSubtle}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={ringColor}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          fill="none"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <View style={styles.center}>
        <Text style={[styles.pctText, { color: colors.text }]}>
          {centerLabel ?? `${pct}%`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pctText: {
    fontSize: tokens.typography.sizes.caption,
    fontWeight: tokens.typography.weights.bold,
    fontVariant: ['tabular-nums'],
  },
});
