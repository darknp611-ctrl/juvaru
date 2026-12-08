import { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Platform, SafeAreaView, ScrollView, StatusBar as RNStatusBar, StyleSheet, Text, View } from 'react-native';
import { Plus, RefreshCw, ShieldCheck } from 'lucide-react-native';
import type { CaptureRecord, UserDecision } from '@juvaru/core';
import {
  Amount,
  Button,
  Card,
  Chip,
  DesignPlayground,
  EmptyState,
  ThemeProvider,
  Toggle,
  tokens,
  useTheme,
  type ThemeMode,
} from '@juvaru/ui';
import { juvaruCapture } from './src/native/juvaruCapture';

function JuvaruHome() {
  const { colors, mode, scheme, setMode } = useTheme();
  const [hasAccess, setHasAccess] = useState(false);
  const [isDebug, setIsDebug] = useState(false);
  const [testPkgAllowed, setTestPkgAllowed] = useState(false);
  const [items, setItems] = useState<CaptureRecord[]>([]);
  const [showPlayground, setShowPlayground] = useState(false);

  const refresh = useCallback(() => {
    setHasAccess(juvaruCapture.isNotificationAccessEnabled());
    setIsDebug(juvaruCapture.isDebugBuild());
    setTestPkgAllowed(juvaruCapture.isTestPackageAllowed());
    setItems(juvaruCapture.getPendingInbox());
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const canOpenPlayground = __DEV__ || isDebug;

  if (canOpenPlayground && showPlayground) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
        <DesignPlayground onClose={() => setShowPlayground(false)} />
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      </SafeAreaView>
    );
  }

  const handleToggleTestPkg = (next: boolean) => {
    juvaruCapture.setTestPackageAllowed(next);
    refresh();
  };

  const handleDecision = (captureId: string, decision: UserDecision) => {
    juvaruCapture.applyDecision(captureId, decision);
    refresh();
  };

  const themeModes: ThemeMode[] = ['light', 'dark', 'system'];

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      testID="juvaru-home-screen"
    >
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: colors.text }]} testID="juvaru-app-title">
              Juvaru
            </Text>
            <Text
              style={[styles.subtitle, { color: colors.textMuted }]}
              testID="notification-access-status"
            >
              Notification Access: {hasAccess ? 'ENABLED' : 'DISABLED'}
            </Text>
          </View>
          {canOpenPlayground ? (
            <Chip
              label="Playground"
              testID="open-playground-btn"
              onPress={() => setShowPlayground(true)}
            />
          ) : null}
        </View>

        <View style={styles.controls}>
          {!hasAccess ? (
            <Button
              label="Enable Notification Access"
              variant="secondary"
              icon={<ShieldCheck color={colors.primary} size={18} />}
              testID="open-access-settings-btn"
              onPress={() => juvaruCapture.openNotificationAccessSettings()}
            />
          ) : null}

          {isDebug ? (
            <Toggle
              label={`Debug Shell Allowlist: ${testPkgAllowed ? 'ON' : 'OFF'}`}
              description="Debug builds only: captures adb test notifications"
              value={testPkgAllowed}
              testID="toggle-debug-allowlist-btn"
              onValueChange={handleToggleTestPkg}
            />
          ) : null}

          <Button
            label="Refresh Pending Inbox"
            icon={<RefreshCw color={colors.onPrimary} size={18} />}
            testID="refresh-inbox-btn"
            onPress={refresh}
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Pending Inbox</Text>
        </View>

        <View style={styles.list} testID="pending-inbox-list">
          {items.length === 0 ? (
            <Card>
              <EmptyState
                title="No captured payments yet"
                description="Allowlisted wallet notifications will appear here automatically."
                testID="empty-inbox-text"
              />
            </Card>
          ) : (
            items.map((item, idx) => (
              <Card key={item.id} testID={`capture-card-${idx}`}>
                <View style={styles.cardTop}>
                  <Text
                    style={[styles.merchant, { color: colors.text }]}
                    testID={`capture-merchant-${idx}`}
                  >
                    {item.merchant}
                  </Text>
                  <Amount
                    amountMinor={item.amountMinor}
                    currency={item.currency}
                    direction="neutral"
                    testID={`capture-amount-${idx}`}
                  />
                </View>
                <Text
                  style={[styles.meta, { color: colors.textMuted }]}
                  testID={`capture-decision-${idx}`}
                >
                  Status: {item.status} | Decision: {item.decision}
                </Text>
                <View style={styles.actionsRow}>
                  <Button
                    label="Personal"
                    variant="secondary"
                    style={styles.actionBtn}
                    testID={`action-personal-${idx}`}
                    onPress={() => handleDecision(item.id, 'PERSONAL')}
                  />
                  <Button
                    label="Share"
                    variant="secondary"
                    style={styles.actionBtn}
                    testID={`action-share-${idx}`}
                    onPress={() => handleDecision(item.id, 'SHARED')}
                  />
                  <Button
                    label="Ignore"
                    variant="ghost"
                    style={styles.actionBtn}
                    testID={`action-ignore-${idx}`}
                    onPress={() => handleDecision(item.id, 'IGNORED')}
                  />
                </View>
              </Card>
            ))
          )}
        </View>

        <Card testID="balance-summary-card">
          <View style={styles.balanceRow}>
            <View>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Net Balance</Text>
              <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                Confirm captures before creating shared debts
              </Text>
            </View>
            <Amount amountMinor={0} currency="USD" direction="neutral" label="settled" />
          </View>
        </Card>

        <Button
          label="Add Expense (Phase 1)"
          variant="secondary"
          disabled
          icon={<Plus color={colors.primary} size={18} />}
          testID="quick-add-expense-btn"
          onPress={() => {}}
        />

        <View style={styles.themeRow}>
          {themeModes.map((m) => (
            <Chip
              key={m}
              label={`Theme: ${m}`}
              selected={mode === m}
              testID={`theme-mode-${m}`}
              onPress={() => setMode(m)}
            />
          ))}
        </View>
      </ScrollView>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <JuvaruHome />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? tokens.spacing.xl) : 0,
    paddingBottom: Platform.OS === 'android' ? tokens.spacing.lg : 0,
  },
  container: {
    padding: tokens.spacing.lg,
    gap: tokens.spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: tokens.typography.sizes.display,
    fontWeight: tokens.typography.weights.bold,
  },
  subtitle: {
    fontSize: tokens.typography.sizes.caption,
    marginTop: tokens.spacing.xs,
  },
  controls: {
    gap: tokens.spacing.sm,
  },
  sectionHeader: {
    marginTop: tokens.spacing.xs,
  },
  sectionTitle: {
    fontSize: tokens.typography.sizes.title,
    fontWeight: tokens.typography.weights.bold,
  },
  list: {
    gap: tokens.spacing.sm,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: tokens.spacing.xs,
  },
  merchant: {
    fontSize: tokens.typography.sizes.body,
    fontWeight: tokens.typography.weights.bold,
  },
  meta: {
    fontSize: tokens.typography.sizes.caption,
    marginBottom: tokens.spacing.md,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: tokens.spacing.sm,
  },
  actionBtn: {
    flex: 1,
    paddingHorizontal: tokens.spacing.sm,
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  themeRow: {
    flexDirection: 'row',
    gap: tokens.spacing.sm,
    flexWrap: 'wrap',
  },
});
