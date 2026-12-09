import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

export interface ProgressBarProps {
  ratio: number;
  tone?: 'auto' | 'primary' | 'ochre' | 'eugenia' | 'positive';
  height?: number;
  testID?: string;
}

export function ProgressBar({
  ratio,
  tone = 'auto',
  height = 8,
  testID,
}: ProgressBarProps) {
  const { colors } = useTheme();
  const clamped = Math.max(0, Math.min(1, ratio));

  const fillColor =
    tone === 'eugenia'
      ? colors.eugenia
      : tone === 'ochre'
      ? colors.ochreSolid
      : tone === 'positive'
      ? colors.positive
      : tone === 'primary'
      ? colors.primary
      : ratio >= 1
      ? colors.eugenia
      : ratio >= 0.8
      ? colors.ochreSolid
      : colors.primary;

  return (
    <View
      testID={testID}
      style={[
        styles.track,
        {
          height,
          borderRadius: height / 2,
          backgroundColor: colors.surfaceSubtle,
        },
      ]}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${Math.round(clamped * 100)}%`,
            backgroundColor: fillColor,
            borderRadius: height / 2,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
