import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Wallet } from 'lucide-react-native';
import { tokens, type ThemeMode } from './theme/tokens';
import { useTheme } from './theme/ThemeProvider';
import { Amount } from './components/Amount';
import { Avatar } from './components/Avatar';
import { BottomSheet } from './components/BottomSheet';
import { Button } from './components/Button';
import { Card } from './components/Card';
import { Chip } from './components/Chip';
import { EmptyState } from './components/EmptyState';
import { Input } from './components/Input';
import { ListItem } from './components/ListItem';
import { Toggle } from './components/Toggle';

export function DesignPlayground({ onClose }: { onClose: () => void }) {
  const { colors, mode, scheme, setMode } = useTheme();
  const [sampleInput, setSampleInput] = useState('24.50');
  const [sampleToggle, setSampleToggle] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);

  const modes: ThemeMode[] = ['light', 'dark', 'system'];
  const colorEntries = Object.entries(colors) as Array<[string, string]>;

  return (
    <ScrollView
      testID="design-playground-screen"
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.topRow}>
        <Text style={[styles.display, { color: colors.text }]}>Design Playground</Text>
        <Button label="Close" variant="ghost" testID="playground-close-btn" onPress={onClose} />
      </View>

      <Text style={[styles.caption, { color: colors.textMuted }]}>
        Active mode: {mode} (resolved: {scheme})
      </Text>

      <View style={styles.chipRow}>
        {modes.map((m) => (
          <Chip
            key={m}
            label={m.toUpperCase()}
            selected={mode === m}
            testID={`playground-theme-${m}`}
            onPress={() => setMode(m)}
          />
        ))}
      </View>

      <Card style={styles.section}>
        <Text style={[styles.title, { color: colors.text }]}>Color Tokens</Text>
        {colorEntries.map(([name, hex]) => (
          <View key={name} style={styles.swatchRow}>
            <View style={[styles.swatch, { backgroundColor: hex, borderColor: colors.border }]} />
            <Text style={[styles.body, { color: colors.text }]}>{name}</Text>
            <Text style={[styles.caption, { color: colors.textMuted }]}>{hex}</Text>
          </View>
        ))}
      </Card>

      <Card style={styles.section}>
        <Text style={[styles.title, { color: colors.text }]}>Typography</Text>
        <Text style={[styles.display, { color: colors.text }]}>Display 32</Text>
        <Text style={[styles.title, { color: colors.text }]}>Title 22</Text>
        <Text style={[styles.body, { color: colors.text }]}>Body 16</Text>
        <Text style={[styles.caption, { color: colors.textMuted }]}>Caption 13</Text>
      </Card>

      <Card style={styles.section}>
        <Text style={[styles.title, { color: colors.text }]}>UI Kit Components</Text>
        <View style={styles.stack}>
          <Button
            label="Primary Button"
            icon={<Wallet color={colors.onPrimary} size={18} />}
            onPress={() => setSheetOpen(true)}
          />
          <Button label="Secondary Button" variant="secondary" onPress={() => {}} />
          <ListItem
            title="Alex Rivera"
            subtitle="Settled dinner"
            left={<Avatar name="Alex Rivera" />}
            right={<Amount amountMinor={1850} currency="USD" direction="owed" />}
          />
          <ListItem
            title="Sam Chen"
            subtitle="Coffee split"
            left={<Avatar name="Sam Chen" />}
            right={<Amount amountMinor={625} currency="USD" direction="owe" />}
          />
          <Input
            label="Amount"
            value={sampleInput}
            onChangeText={setSampleInput}
            keyboardType="decimal-pad"
          />
          <Toggle
            label="Auto-capture allowlist"
            description="Only read allowlisted wallet apps"
            value={sampleToggle}
            onValueChange={setSampleToggle}
          />
          <EmptyState
            title="All caught up"
            description="No unreviewed captures left."
          />
        </View>
      </Card>

      <BottomSheet visible={sheetOpen} title="Sample Sheet" onClose={() => setSheetOpen(false)}>
        <Text style={[styles.body, { color: colors.textMuted }]}>
          Respects system reduced motion settings.
        </Text>
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: tokens.spacing.lg,
    gap: tokens.spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    gap: tokens.spacing.sm,
  },
  section: {
    gap: tokens.spacing.sm,
  },
  stack: {
    gap: tokens.spacing.md,
  },
  swatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: tokens.spacing.xs,
  },
  swatch: {
    width: 24,
    height: 24,
    borderRadius: tokens.radius.sm,
    borderWidth: 1,
  },
  display: {
    fontSize: tokens.typography.sizes.display,
    fontWeight: tokens.typography.weights.bold,
  },
  title: {
    fontSize: tokens.typography.sizes.title,
    fontWeight: tokens.typography.weights.bold,
  },
  body: {
    fontSize: tokens.typography.sizes.body,
  },
  caption: {
    fontSize: tokens.typography.sizes.caption,
  },
});
