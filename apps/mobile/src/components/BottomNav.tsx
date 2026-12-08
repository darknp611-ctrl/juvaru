import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Home, Settings, UserCheck, Users, Wallet } from 'lucide-react-native';
import { tokens, useTheme } from '@juvaru/ui';
import type { MainTab } from '../types/navigation';

export interface BottomNavProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
}

const TABS: ReadonlyArray<{
  readonly id: MainTab;
  readonly label: string;
}> = [
  { id: 'home', label: 'Home' },
  { id: 'groups', label: 'Groups' },
  { id: 'friends', label: 'Friends' },
  { id: 'personal', label: 'Personal' },
  { id: 'settings', label: 'Settings' },
];

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  const { colors } = useTheme();

  const renderIcon = (id: MainTab, color: string) => {
    switch (id) {
      case 'home':
        return <Home color={color} size={20} />;
      case 'groups':
        return <Users color={color} size={20} />;
      case 'friends':
        return <UserCheck color={color} size={20} />;
      case 'personal':
        return <Wallet color={color} size={20} />;
      case 'settings':
        return <Settings color={color} size={20} />;
    }
  };

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      ]}
      testID="bottom-nav-bar"
    >
      {TABS.map((t) => {
        const selected = activeTab === t.id;
        const fg = selected ? colors.primary : colors.textMuted;
        return (
          <Pressable
            key={t.id}
            accessibilityRole="button"
            accessibilityLabel={t.label}
            accessibilityState={{ selected }}
            onPress={() => onSelectTab(t.id)}
            testID={`nav-tab-${t.id}`}
            style={({ pressed }) => [
              styles.tab,
              {
                backgroundColor: selected ? colors.primarySoft : 'transparent',
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            {renderIcon(t.id, fg)}
            <Text style={[styles.label, { color: fg }]} numberOfLines={1}>
              {t.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingHorizontal: tokens.spacing.xs,
    paddingVertical: tokens.spacing.xs,
    gap: tokens.spacing.xs,
  },
  tab: {
    flex: 1,
    minHeight: 48,
    borderRadius: tokens.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: tokens.spacing.xs,
    gap: tokens.spacing.xs,
  },
  label: {
    fontSize: tokens.typography.sizes.caption,
    fontWeight: tokens.typography.weights.semibold,
  },
});
