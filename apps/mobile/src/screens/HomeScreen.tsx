import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Plus, RefreshCw, ShieldCheck } from 'lucide-react-native';
import {
  buildDigestSummary,
  computeConvertedNetBalances,
  resolveEffectiveExpenses,
  suggestForMerchant,
  type CaptureRecord,
  type UserDecision,
} from '@juvaru/core';
import {
  Amount,
  Button,
  Card,
  Chip,
  EmptyState,
  ListItem,
  Toggle,
  tokens,
  useTheme,
  type ThemeMode,
} from '@juvaru/ui';
import { t } from '../i18n';
import type { AppDataSnapshot, Route } from '../types/navigation';

export interface HomeScreenProps {
  data: AppDataSnapshot;
  focusedCaptureId?: string;
  onRefresh: () => void;
  onToggleTestPkg: (enabled: boolean) => void;
  onDisableDigestMode: () => Promise<void>;
  onCapturePersonal: (capture: CaptureRecord) => void;
  onCapturePerson: (capture: CaptureRecord) => void;
  onCaptureShare: (capture: CaptureRecord) => void;
  onCaptureIgnore: (captureId: string) => void;
  onNavigate: (route: Route) => void;
  onSyncNow: () => void;
}

export function HomeScreen({
  data,
  focusedCaptureId,
  onRefresh,
  onToggleTestPkg,
  onDisableDigestMode,
  onCapturePersonal,
  onCapturePerson,
  onCaptureShare,
  onCaptureIgnore,
  onNavigate,
  onSyncNow,
}: HomeScreenProps) {
  const { colors, mode, setMode } = useTheme();
  const canOpenPlayground = __DEV__ || data.isDebugBuild;
  const themeModes: ThemeMode[] = ['light', 'dark', 'system'];

  const netHome =
    computeConvertedNetBalances(data.ledgerEntries, data.homeCurrency)[data.currentUserId] ?? 0;
  const netDirection = netHome > 0 ? 'owed' : netHome < 0 ? 'owe' : 'neutral';
  const netLabel = netHome === 0 ? 'settled' : undefined;

  const recentExpenses = resolveEffectiveExpenses(data.ledgerEntries)
    .filter((r) => !r.isDeleted)
    .slice(-5)
    .reverse();

  const digest = useMemo(
    () => buildDigestSummary(data.captures, Date.now(), 24),
    [data.captures]
  );

  const handleDecisionPress = (item: CaptureRecord, decision: UserDecision) => {
    if (decision === 'PERSONAL') {
      onCapturePersonal(item);
    } else if (decision === 'SHARED') {
      onCaptureShare(item);
    } else {
      onCaptureIgnore(item.id);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      testID="juvaru-home-screen"
    >
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={[styles.title, { color: colors.text }]} testID="juvaru-app-title">
            Juvaru
          </Text>
          <Text
            style={[styles.subtitle, { color: colors.textMuted }]}
            testID="notification-access-status"
          >
            Notification Access: {data.hasNotificationAccess ? 'ENABLED' : 'DISABLED'}
          </Text>
        </View>
        <View style={styles.headerChips}>
          {canOpenPlayground ? (
            <Chip
              label="Playground"
              testID="open-playground-btn"
              onPress={() => onNavigate({ name: 'playground' })}
            />
          ) : null}
        </View>
      </View>

      <View style={styles.controls}>
        {!data.hasNotificationAccess ? (
          <Button
            label="Enable Notification Access"
            variant="secondary"
            icon={<ShieldCheck color={colors.primary} size={18} />}
            testID="open-access-settings-btn"
            onPress={() => onNavigate({ name: 'captureOnboarding' })}
          />
        ) : null}

        {data.isDebugBuild ? (
          <Toggle
            label={`Debug Shell Allowlist: ${data.testPkgAllowed ? 'ON' : 'OFF'}`}
            description="Debug builds only: captures adb test notifications"
            value={data.testPkgAllowed}
            testID="toggle-debug-allowlist-btn"
            onValueChange={onToggleTestPkg}
          />
        ) : null}

        <Button
          label="Refresh Pending Inbox"
          icon={<RefreshCw color={colors.onPrimary} size={18} />}
          testID="refresh-inbox-btn"
          onPress={onRefresh}
        />
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t(data.locale, 'pendingInboxTitle')}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          {t(data.locale, 'confirmBeforeShareNote')}
        </Text>
      </View>

      {data.digestSettings.enabled ? (
        <Card testID="home-digest-card">
          <Text style={[styles.merchant, { color: colors.text }]}>
            {t(data.locale, 'digestModeTitle')}
          </Text>
          <Text
            style={[styles.subtitle, { color: colors.textMuted }]}
            testID="home-digest-summary-text"
          >
            {`${digest.captureCount} quiet capture(s) in last 24h${
              digest.merchants.length > 0 ? ` • ${digest.merchants.slice(0, 3).join(', ')}` : ''
            }`}
          </Text>
          <View style={styles.syncRow}>
            <Button
              label={t(data.locale, 'instantModeWarningBtn')}
              variant="secondary"
              testID="home-switch-instant-btn"
              onPress={() => void onDisableDigestMode()}
            />
          </View>
        </Card>
      ) : null}

      <View style={styles.list} testID="pending-inbox-list">
        {data.captures.length === 0 ? (
          <Card>
            <EmptyState
              title={t(data.locale, 'captureInboxEmptyTitle')}
              description={t(data.locale, 'captureInboxEmptyDesc')}
              testID="empty-inbox-text"
            />
          </Card>
        ) : (
          data.captures.map((item, idx) => {
            const suggestion = suggestForMerchant(item.merchant, data.merchantRules);
            const isFocused = focusedCaptureId === item.id;
            return (
              <Card key={item.id} testID={`capture-card-${idx}`}>
                <View style={styles.cardTop}>
                  <Text
                    style={[
                      styles.merchant,
                      { color: isFocused ? colors.primary : colors.text },
                    ]}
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
                  style={[
                    styles.meta,
                    { color: item.needsDetails ? colors.warning : colors.textMuted },
                  ]}
                  testID={`capture-decision-${idx}`}
                >
                  {item.needsDetails ? `${t(data.locale, 'needsDetailsBadge')} • ` : ''}
                  Status: {item.status} | Decision: {item.decision}
                </Text>
                {suggestion ? (
                  <Text
                    style={[styles.suggestionText, { color: colors.primary }]}
                    testID={`capture-suggestion-${idx}`}
                  >
                    {`${t(data.locale, 'suggestedLabel')}: ${suggestion.suggestedDecision} • ${suggestion.suggestedCategory}`}
                  </Text>
                ) : null}
                <View style={styles.actionsRow}>
                  <Button
                    label={t(data.locale, 'personalBtn')}
                    variant="secondary"
                    style={styles.actionBtn}
                    testID={`action-personal-${idx}`}
                    onPress={() => handleDecisionPress(item, 'PERSONAL')}
                  />
                  <Button
                    label={t(data.locale, 'personBtn')}
                    variant="secondary"
                    style={styles.actionBtn}
                    testID={`action-person-${idx}`}
                    onPress={() => onCapturePerson(item)}
                  />
                  <Button
                    label={t(data.locale, 'shareBtn')}
                    variant="secondary"
                    style={styles.actionBtn}
                    testID={`action-share-${idx}`}
                    onPress={() => handleDecisionPress(item, 'SHARED')}
                  />
                  <Button
                    label={t(data.locale, 'ignoreBtn')}
                    variant="ghost"
                    style={styles.actionBtn}
                    testID={`action-ignore-${idx}`}
                    onPress={() => handleDecisionPress(item, 'IGNORED')}
                  />
                </View>
              </Card>
            );
          })
        )}
      </View>

      <Card testID="balance-summary-card">
        <View style={styles.balanceRow}>
          <View style={styles.balanceCopy}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {`${t(data.locale, 'netBalanceLabel')} (${data.homeCurrency})`}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Pending outbox: {data.pendingOutboxCount}
              {data.conflictOutboxCount > 0 ? ` | Conflicts: ${data.conflictOutboxCount}` : ''}
            </Text>
          </View>
          <Amount
            amountMinor={netHome}
            currency={data.homeCurrency}
            direction={netDirection}
            label={netLabel}
            testID="home-net-balance-amount"
          />
        </View>
        {data.pendingOutboxCount > 0 ? (
          <View style={styles.syncRow}>
            <Button
              label="Sync Outbox Now"
              variant="secondary"
              testID="home-sync-now-btn"
              onPress={onSyncNow}
            />
          </View>
        ) : null}
      </Card>

      <View style={styles.actionsRow}>
        <Button
          label={t(data.locale, 'quickAddBtn')}
          style={styles.actionBtn}
          icon={<Plus color={colors.onPrimary} size={18} />}
          testID="quick-add-expense-btn"
          onPress={() => onNavigate({ name: 'addExpense' })}
        />
        <Button
          label={t(data.locale, 'scanReceiptPhotoBtn')}
          variant="secondary"
          style={styles.actionBtn}
          testID="home-receipt-ocr-btn"
          onPress={() => onNavigate({ name: 'captureHealth' })}
        />
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Shared Activity</Text>
      </View>

      {recentExpenses.length === 0 ? (
        <Card>
          <EmptyState
            title="No shared expenses yet"
            description="Tap Add Expense or Share a captured payment to split with friends or groups."
            testID="home-empty-activity"
          />
        </Card>
      ) : (
        <Card testID="home-activity-card">
          {recentExpenses.map((resolved, idx) => {
            const entry = resolved.effectiveEntry;
            return (
              <ListItem
                key={resolved.rootId}
                title={entry.description}
                subtitle={`Split: ${entry.splitType ?? 'equal'}${resolved.isDisputed ? ' • DISPUTED' : ''}`}
                testID={`home-activity-item-${idx}`}
                right={
                  <Amount
                    amountMinor={entry.amountMinor}
                    currency={entry.currency}
                    direction="neutral"
                  />
                }
                onPress={() => onNavigate({ name: 'expenseDetail', rootEntryId: resolved.rootId })}
              />
            );
          })}
        </Card>
      )}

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
  );
}

const styles = StyleSheet.create({
  container: {
    padding: tokens.spacing.lg,
    gap: tokens.spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerCopy: {
    flex: 1,
  },
  headerChips: {
    flexDirection: 'row',
    gap: tokens.spacing.xs,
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
  suggestionText: {
    fontSize: tokens.typography.sizes.caption,
    fontWeight: tokens.typography.weights.semibold,
    marginBottom: tokens.spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.spacing.xs,
  },
  actionBtn: {
    flexGrow: 1,
    paddingHorizontal: tokens.spacing.sm,
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceCopy: {
    flex: 1,
    marginRight: tokens.spacing.md,
  },
  syncRow: {
    marginTop: tokens.spacing.md,
  },
  themeRow: {
    flexDirection: 'row',
    gap: tokens.spacing.sm,
    flexWrap: 'wrap',
  },
});
