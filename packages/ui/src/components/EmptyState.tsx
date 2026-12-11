import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { tokens } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  testID?: string;
}

export function EmptyState({ title, description, icon, action, testID }: EmptyStateProps) {
  const { colors } = useTheme();

  return (
    <View testID={testID} style={styles.container}>
      {icon ? (
        <View style={styles.icon}>{icon}</View>
      ) : (
        <View style={styles.shapeStage}>
          <View
            style={[
              styles.outerRing,
              { backgroundColor: colors.primarySoft, borderColor: colors.primary },
            ]}
          />
          <View style={[styles.orbitDot, { backgroundColor: colors.warningFill }]} />
          <View style={[styles.badgeCore, { backgroundColor: colors.secondarySoft }]}>
            <Sparkles color={colors.secondary} size={24} />
          </View>
        </View>
      )}
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.description, { color: colors.textMuted }]}>{description}</Text>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: tokens.spacing.lg,
  },
  icon: {
    marginBottom: tokens.spacing.md,
  },
  shapeStage: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: tokens.spacing.md,
  },
  outerRing: {
    position: 'absolute',
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
  },
  orbitDot: {
    position: 'absolute',
    top: 4,
    right: 6,
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  badgeCore: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: tokens.typography.sizes.title,
    fontWeight: tokens.typography.weights.semibold,
    textAlign: 'center',
    marginBottom: tokens.spacing.xs,
  },
  description: {
    fontSize: tokens.typography.sizes.body,
    textAlign: 'center',
  },
  action: {
    marginTop: tokens.spacing.md,
  },
});
