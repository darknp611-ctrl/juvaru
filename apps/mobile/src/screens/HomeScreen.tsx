import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Plus, ShieldCheck } from 'lucide-react-native';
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
  Avatar,
  Button,
  Card,
  EmptyState,
  ListItem,
  SwipeableItemCard,
  tokens,
  useTheme,
} from '@juvaru/ui';
import { t } from '../i18n';
import type { AppDataSnapshot, Route } from '../types/navigation';
import { formatMinorPlain } from '../utils/formatting';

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
  onDisableDigestMode,
  onCapturePersonal,
  onCapturePerson,
  onCaptureShare,
  onCaptureIgnore,
  onNavigate,
}: HomeScreenProps) {
  const { colors } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const balances = useMemo(
    () => computeConvertedNetBalances(data.ledgerEntries, data.homeCurrency),
    [data.ledgerEntries, data.homeCurrency]
  );

  let owedToYouMinor = 0;
  let youOweMinor = 0;
  for (const [pid, bal] of Object.entries(balances)) {
    if (pid === data.currentUserId) continue;
    if (bal < 0) {
      owedToYouMinor += Math.abs(bal);
    } else if (bal > 0) {
      youOweMinor += bal;
    }
  }
  const netHome = owedToYouMinor - youOweMinor;
  const netDirection = netHome > 0 ? 'owed' : netHome < 0 ? 'owe' : 'neutral';
  const netLabel = netHome === 0 ? 'settled' : undefined;

  const recentExpenses = useMemo(
    () =>
      resolveEffectiveExpenses(data.ledgerEntries)
        .filter((r) => !r.isDeleted)
        .slice(-5)
        .reverse(),
    [data.ledgerEntries]
  );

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

  const handlePullRefresh = () => {
    setRefreshing(true);
    onRefresh();
    setTimeout(() => setRefreshing(false), 350);
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      testID="juvaru-home-screen"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handlePullRefresh}
          tintColor={colors.primary}
        />
      }
    >
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={[styles.title, { color: colors.text }]} testID="juvaru-app-title">
            {t(data.locale, 'appName')}
          </Text>
          <Text
            style={[styles.subtitle, { color: colors.textMuted }]}
            testID="notification-access-status"
          >
            {data.hasNotificationAccess
              ? `${t(data.locale, 'appsToWatchTitle')}: ${data.allowlist.length}`
              : 'Notification Access: DISABLED'}
          </Text>
        </View>
      </View>

      {!data.hasNotificationAccess ? (
        <Button
          label="Enable Notification Access"
          variant="secondary"
          icon={<ShieldCheck color={colors.primary} size={18} />}
          testID="open-access-settings-btn"
          onPress={() => onNavigate({ name: 'captureOnboarding' })}
        />
      ) : null}

      <Card
        testID="balance-summary-card"
        style={[styles.heroCard, { backgroundColor: colors.primary, borderColor: colors.primary }]}
      >
        <View style={[styles.heroStripe, { backgroundColor: colors.naples }]} />
        <Text style={[styles.heroCaption, { color: colors.onPrimary }]}>
          {`${t(data.locale, 'netBalanceLabel')} (${data.homeCurrency})`}
        </Text>
        <Text
          style={[styles.heroAmount, { color: colors.onPrimary }]}
          testID="home-net-balance-amount"
        >
          {netDirection === 'owed' ? '+' : netDirection === 'owe' ? '−' : ''}
          {data.homeCurrency} {formatMinorPlain(Math.abs(netHome))}
          {netLabel ? ` (${netLabel})` : ''}
        </Text>
        <View style={styles.heroBadgesRow}>
          <View
            style={[styles.heroBadge, { backgroundColor: colors.positiveSoft }]}
            testID="home-owed-badge"
          >
            <Text style={[styles.heroBadgeText, { color: colors.positive }]}>
              {t(data.locale, 'youAreOwedBadge')} +{formatMinorPlain(owedToYouMinor)}
            </Text>
          </View>
          <View
            style={[styles.heroBadge, { backgroundColor: colors.eugeniaSoft }]}
            testID="home-owe-badge"
          >
            <Text style={[styles.heroBadgeText, { color: colors.eugenia }]}>
              {t(data.locale, 'youOweBadge')} −{formatMinorPlain(youOweMinor)}
            </Text>
          </View>
        </View>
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
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t(data.locale, 'pendingInboxTitle')}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          {t(data.locale, 'confirmBeforeShareNote')}
        </Text>
      </View>

      {data.digestSettings.enabled ? (
        <Card testID="home-digest-card" style={{ borderLeftWidth: 4, borderLeftColor: colors.ochreSolid }}>
          <Text style={[styles.merchant, { color: colors.text }]}>
            {t(data.locale, 'digestModeTitle')}
          </Text>
          <Text
            style={[styles.subtitle, { color: colors.textMuted }]}
            testID="home-digest-summary-text"
          >
            {`${digest.captureCount} saved payment(s) in last 24h${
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
              action={
                <Button
                  label={t(data.locale, 'scanReceiptPhotoBtn')}
                  variant="secondary"
                  onPress={() => onNavigate({ name: 'captureHealth' })}
                />
              }
            />
          </Card>
        ) : (
          data.captures.map((item, idx) => {
            const suggestion = suggestForMerchant(item.merchant, data.merchantRules);
            const isFocused = focusedCaptureId === item.id;
            return (
              <SwipeableItemCard
                key={item.id}
                rightLabel={t(data.locale, 'personalBtn')}
                leftLabel={t(data.locale, 'ignoreBtn')}
                onSwipeRight={() => handleDecisionPress(item, 'PERSONAL')}
                onSwipeLeft={() => handleDecisionPress(item, 'IGNORED')}
                testID={`capture-swipe-${idx}`}
              >
                <Card
                  testID={`capture-card-${idx}`}
                  style={[styles.captureCard, { borderLeftColor: colors.ochreSolid }]}
                >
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
                      { color: item.needsDetails ? colors.ochre : colors.textMuted },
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
                      label={t(data.locale, 'shareBtn')}
                      variant="secondary"
                      style={styles.actionBtn}
                      testID={`action-share-${idx}`}
                      onPress={() => handleDecisionPress(item, 'SHARED')}
                    />
                    <Button
                      label={t(data.locale, 'personBtn')}
                      variant="ghost"
                      style={styles.actionBtn}
                      testID={`action-person-${idx}`}
                      onPress={() => onCapturePerson(item)}
                    />
                    <Button
                      label={t(data.locale, 'ignoreBtn')}
                      variant="ghost"
                      style={styles.actionBtn}
                      testID={`action-ignore-${idx}`}
                      onPress={() => handleDecisionPress(item, 'IGNORED')}
                    />
                  </View>
                  <Text style={[styles.swipeHint, { color: colors.textMuted }]}>
                    {t(data.locale, 'swipeHintLabel')}
                  </Text>
                </Card>
              </SwipeableItemCard>
            );
          })
        )}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Shared Activity</Text>
      </View>

      {recentExpenses.length === 0 ? (
        <Card>
          <EmptyState
            title="No shared expenses yet"
            description="Tap Quick Add or Split an item above to start."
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
                left={<Avatar name={entry.description} size={36} />}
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
  title: {
    fontSize: tokens.typography.sizes.display,
    fontWeight: tokens.typography.weights.bold,
  },
  subtitle: {
    fontSize: tokens.typography.sizes.caption,
    marginTop: tokens.spacing.xs,
  },
  heroCard: {
    overflow: 'hidden',
    gap: tokens.spacing.sm,
  },
  heroStripe: {
    height: 4,
    marginHorizontal: -tokens.spacing.lg,
    marginTop: -tokens.spacing.lg,
    marginBottom: tokens.spacing.xs,
  },
  heroCaption: {
    fontSize: tokens.typography.sizes.caption,
    fontWeight: tokens.typography.weights.medium,
    opacity: 0.9,
  },
  heroAmount: {
    fontSize: tokens.typography.sizes.display,
    fontWeight: tokens.typography.weights.bold,
    fontVariant: ['tabular-nums'],
  },
  heroBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.spacing.sm,
  },
  heroBadge: {
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.xs,
    borderRadius: tokens.radius.lg,
  },
  heroBadgeText: {
    fontSize: tokens.typography.sizes.caption,
    fontWeight: tokens.typography.weights.bold,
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
  captureCard: {
    borderLeftWidth: 4,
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
    flex: 1,
    marginRight: tokens.spacing.sm,
  },
  meta: {
    fontSize: tokens.typography.sizes.caption,
    marginBottom: tokens.spacing.sm,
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
  },
  swipeHint: {
    fontSize: tokens.typography.sizes.caption,
    marginTop: tokens.spacing.sm,
    textAlign: 'center',
  },
  syncRow: {
    marginTop: tokens.spacing.md,
  },
});
