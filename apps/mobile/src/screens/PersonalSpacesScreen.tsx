import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { BarChart3, ChevronLeft, ChevronRight, Wallet } from 'lucide-react-native';
import {
  buildMonthCloseSummary,
  computeBudgetProgress,
  suggestForMerchant,
  type BudgetRule,
} from '@juvaru/core';
import {
  Amount,
  BottomSheet,
  BudgetRing,
  Button,
  Card,
  Chip,
  EmptyState,
  FloatingActionButton,
  Input,
  ListItem,
  ProgressBar,
  Toggle,
  tokens,
  useTheme,
} from '@juvaru/ui';
import type { PersonalEntryRecord } from '../data/localDb';
import { t, type AppLocale } from '../i18n';
import type { AppDataSnapshot } from '../types/navigation';
import {
  computeUserSharedShareForMonth,
  createUuidV4,
  currentMonthKey,
  formatMinorPlain,
  parseMajorToMinor,
} from '../utils/formatting';

export interface PersonalSpacesScreenProps {
  data: AppDataSnapshot;
  onAddPersonalEntry: (entry: PersonalEntryRecord) => Promise<void>;
  onCreateSpace: (name: string, currency: string) => Promise<void>;
  onUpdateReimbursement: (
    entryId: string,
    status: PersonalEntryRecord['reimbursementStatus']
  ) => Promise<void>;
  onSaveBudget: (budget: Omit<BudgetRule, 'id'> & { id?: string }) => Promise<void>;
  onLearnMerchantRule: (merchant: string, category: string) => Promise<void>;
  onOpenInsights: () => void;
}

const CATEGORIES = ['General', 'Food', 'Transport', 'Utilities', 'Work'] as const;
const BUDGET_CATEGORIES = ['ALL', ...CATEGORIES] as const;

function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr) || 2026;
  const monthIdx = (Number(mStr) || 1) - 1 + delta;
  const d = new Date(year, monthIdx, 15);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthTitle(monthKey: string, locale: AppLocale): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr) || 2026;
  const monthIdx = (Number(mStr) || 1) - 1;
  const d = new Date(year, monthIdx, 15);
  try {
    const label = new Intl.DateTimeFormat(locale === 'fr' ? 'fr-CA' : 'en-US', {
      month: 'long',
      year: 'numeric',
    }).format(d);
    return label.charAt(0).toUpperCase() + label.slice(1);
  } catch {
    return monthKey;
  }
}

export function PersonalSpacesScreen({
  data,
  onAddPersonalEntry,
  onCreateSpace,
  onUpdateReimbursement,
  onSaveBudget,
  onLearnMerchantRule,
  onOpenInsights,
}: PersonalSpacesScreenProps) {
  const { colors } = useTheme();
  const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(
    data.personalSpaces[0]?.id ?? null
  );
  const activeSpace =
    data.personalSpaces.find((s) => s.id === selectedSpaceId) ?? data.personalSpaces[0] ?? null;

  const [monthKey, setMonthKey] = useState(currentMonthKey());
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [amountText, setAmountText] = useState('');
  const [merchant, setMerchant] = useState('');
  const [category, setCategory] = useState<string>('General');
  const [isReimbursable, setIsReimbursable] = useState(false);
  const [budgetCategory, setBudgetCategory] = useState<string>('ALL');
  const [budgetLimitText, setBudgetLimitText] = useState('');
  const [newSpaceName, setNewSpaceName] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const spaceCurrency = activeSpace?.currency ?? data.homeCurrency;

  const spaceEntries = useMemo(
    () =>
      data.personalEntries.filter(
        (e) => (!activeSpace || e.spaceId === activeSpace.id) && e.monthKey === monthKey
      ),
    [activeSpace, data.personalEntries, monthKey]
  );

  const sharedShareMinor = useMemo(
    () =>
      computeUserSharedShareForMonth(
        data.ledgerEntries,
        data.currentUserId,
        monthKey,
        spaceCurrency
      ),
    [data.currentUserId, data.ledgerEntries, monthKey, spaceCurrency]
  );

  const monthSummary = useMemo(
    () =>
      activeSpace
        ? buildMonthCloseSummary(
            data.personalEntries,
            sharedShareMinor,
            monthKey,
            activeSpace.id,
            spaceCurrency
          )
        : null,
    [activeSpace, data.personalEntries, monthKey, sharedShareMinor, spaceCurrency]
  );

  const budgetProgressList = useMemo(
    () =>
      activeSpace
        ? computeBudgetProgress(
            data.budgets,
            data.personalEntries,
            monthKey,
            activeSpace.id,
            spaceCurrency
          )
        : [],
    [activeSpace, data.budgets, data.personalEntries, monthKey, spaceCurrency]
  );

  const merchantSuggestion = useMemo(
    () => suggestForMerchant(merchant, data.merchantRules),
    [data.merchantRules, merchant]
  );

  const personalSpendMinor = monthSummary?.personalSpendMinor ?? 0;
  const combinedMonthTotalMinor = monthSummary?.combinedTotalMinor ?? sharedShareMinor;
  const carryForwardCount = monthSummary?.carryForwardItems.length ?? 0;

  const totalBudgetLimitMinor = useMemo(() => {
    const allRule = data.budgets.find(
      (b) => (!activeSpace || b.spaceId === activeSpace.id) && b.category.toUpperCase() === 'ALL'
    );
    if (allRule) return allRule.limitMinor;
    return budgetProgressList.reduce((acc, b) => acc + b.limitMinor, 0);
  }, [activeSpace, budgetProgressList, data.budgets]);

  const budgetRatio =
    totalBudgetLimitMinor > 0 ? combinedMonthTotalMinor / totalBudgetLimitMinor : 0;

  const parsedAddMinor = parseMajorToMinor(amountText);
  const canSubmitAdd = Boolean(activeSpace && parsedAddMinor !== null && parsedAddMinor > 0 && !busy);

  const parsedBudgetMinor = parseMajorToMinor(budgetLimitText);
  const canSaveBudget = Boolean(
    activeSpace && parsedBudgetMinor !== null && parsedBudgetMinor > 0 && !busy
  );

  const categoryColors = (cat: string): { bg: string; fg: string } => {
    const c = cat.toLowerCase();
    if (c === 'food' || c === 'dining') {
      return { bg: colors.ochreSoft, fg: colors.ochre };
    }
    if (c === 'transport' || c === 'groceries') {
      return { bg: colors.positiveSoft, fg: colors.positive };
    }
    if (c === 'work') {
      return { bg: colors.naples, fg: colors.onNaples };
    }
    return { bg: colors.primarySoft, fg: colors.primarySoftText };
  };

  const handleAddEntry = async () => {
    if (!activeSpace) return;
    const amountMinor = parseMajorToMinor(amountText);
    if (amountMinor === null || amountMinor <= 0) {
      setErrorMsg('Enter a positive amount (e.g. 18.50).');
      return;
    }
    setErrorMsg(null);
    setBusy(true);
    try {
      const entry: PersonalEntryRecord = {
        id: createUuidV4(),
        idempotencyKey: createUuidV4(),
        spaceId: activeSpace.id,
        amountMinor,
        currency: spaceCurrency,
        category,
        merchant: merchant.trim() || category,
        monthKey,
        isReimbursable,
        reimbursementStatus: isReimbursable ? 'awaiting_payment' : 'none',
        isMonthClosing: false,
        createdAtMs: Date.now(),
      };
      await onAddPersonalEntry(entry);
      if (merchant.trim()) {
        await onLearnMerchantRule(merchant.trim(), category);
      }
      setAmountText('');
      setMerchant('');
      setIsReimbursable(false);
      setAddSheetOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBudget = async () => {
    if (!activeSpace) return;
    const limitMinor = parseMajorToMinor(budgetLimitText);
    if (limitMinor === null || limitMinor <= 0) {
      setErrorMsg('Enter a positive budget limit (e.g. 200.00).');
      return;
    }
    setErrorMsg(null);
    setBusy(true);
    try {
      const existing = data.budgets.find(
        (b) =>
          b.spaceId === activeSpace.id &&
          b.category.toUpperCase() === budgetCategory.toUpperCase()
      );
      await onSaveBudget({
        id: existing?.id,
        spaceId: activeSpace.id,
        category: budgetCategory,
        limitMinor,
        currency: spaceCurrency,
        monthKey,
      });
      setBudgetLimitText('');
    } finally {
      setBusy(false);
    }
  };

  const handleCloseMonth = async () => {
    if (!activeSpace) return;
    setBusy(true);
    try {
      const closingEntry: PersonalEntryRecord = {
        id: createUuidV4(),
        idempotencyKey: createUuidV4(),
        spaceId: activeSpace.id,
        amountMinor: combinedMonthTotalMinor,
        currency: spaceCurrency,
        category: 'Month Closing',
        merchant: `Closed ${monthKey} (${carryForwardCount} awaiting reimbursement)`,
        monthKey,
        isReimbursable: false,
        reimbursementStatus: 'none',
        isMonthClosing: true,
        createdAtMs: Date.now(),
      };
      await onAddPersonalEntry(closingEntry);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateSpace = async () => {
    if (!newSpaceName.trim()) return;
    setBusy(true);
    try {
      await onCreateSpace(newSpaceName.trim(), data.homeCurrency);
      setNewSpaceName('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.container} testID="personal-spaces-screen">
        <Text style={[styles.screenTitle, { color: colors.text }]}>
          {t(data.locale, 'navPersonal')}
        </Text>

        <View style={styles.monthSwitcher} testID="personal-month-switcher">
          <Button
            label=""
            variant="ghost"
            accessibilityLabel="Previous month"
            icon={<ChevronLeft color={colors.text} size={22} />}
            testID="personal-month-prev-btn"
            onPress={() => setMonthKey((m) => shiftMonthKey(m, -1))}
          />
          <Text style={[styles.monthTitle, { color: colors.text }]} testID="personal-month-label">
            {formatMonthTitle(monthKey, data.locale)}
          </Text>
          <Button
            label=""
            variant="ghost"
            accessibilityLabel="Next month"
            icon={<ChevronRight color={colors.text} size={22} />}
            testID="personal-month-next-btn"
            onPress={() => setMonthKey((m) => shiftMonthKey(m, 1))}
          />
        </View>

        {data.personalSpaces.length > 1 ? (
          <View style={styles.chipRow}>
            {data.personalSpaces.map((s, idx) => (
              <Chip
                key={s.id}
                label={`${s.name} (${s.currency})`}
                selected={activeSpace?.id === s.id}
                testID={`personal-space-chip-${idx}`}
                onPress={() => setSelectedSpaceId(s.id)}
              />
            ))}
          </View>
        ) : null}

        <Card testID="personal-monthly-summary-card">
          <View style={styles.ringSummaryRow}>
            <BudgetRing ratio={budgetRatio} testID="personal-budget-ring" />
            <View style={styles.ringCopy}>
              <Text style={[styles.caption, { color: colors.textMuted }]}>
                Personal + Your Shares ({spaceCurrency})
              </Text>
              <Amount
                amountMinor={combinedMonthTotalMinor}
                currency={spaceCurrency}
                size="title"
                testID="personal-combined-total-amount"
              />
              <Text style={[styles.caption, { color: colors.textMuted }]}>
                {totalBudgetLimitMinor > 0
                  ? `Limit: ${spaceCurrency} ${formatMinorPlain(totalBudgetLimitMinor)}`
                  : `Personal ${spaceCurrency} ${formatMinorPlain(personalSpendMinor)} • Shared ${spaceCurrency} ${formatMinorPlain(sharedShareMinor)}`}
              </Text>
            </View>
          </View>
          <View style={styles.spacer} />
          <Button
            label={t(data.locale, 'openInsightsBtn')}
            variant="secondary"
            icon={<BarChart3 color={colors.primary} size={18} />}
            testID="personal-open-insights-btn"
            onPress={onOpenInsights}
          />
        </Card>

        <Card testID="personal-entries-card">
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Entries ({formatMonthTitle(monthKey, data.locale)})
          </Text>
          {spaceEntries.length === 0 ? (
            <EmptyState
              title="No personal entries this month"
              description="Personal expenses and confirmed personal captures appear privately here."
              testID="personal-empty-state"
              action={
                <Button
                  label="Add Personal Expense"
                  icon={<Wallet color={colors.onPrimary} size={18} />}
                  testID="personal-empty-add-btn"
                  onPress={() => setAddSheetOpen(true)}
                />
              }
            />
          ) : (
            spaceEntries.map((item, idx) => {
              const badgeStyle = categoryColors(item.category);
              return (
                <ListItem
                  key={item.id}
                  title={item.merchant}
                  subtitle={`${item.category}${item.isMonthClosing ? ' • CLOSING RECORD' : ''}${
                    item.isReimbursable ? ` • ${item.reimbursementStatus}` : ''
                  }`}
                  left={
                    <View style={[styles.catBadge, { backgroundColor: badgeStyle.bg }]}>
                      <Text style={[styles.catBadgeText, { color: badgeStyle.fg }]}>
                        {item.category.slice(0, 3).toUpperCase()}
                      </Text>
                    </View>
                  }
                  testID={`personal-entry-item-${idx}`}
                  right={<Amount amountMinor={item.amountMinor} currency={item.currency} />}
                  onPress={
                    item.isReimbursable
                      ? () =>
                          void onUpdateReimbursement(
                            item.id,
                            item.reimbursementStatus === 'awaiting_payment'
                              ? 'reimbursed'
                              : 'awaiting_payment'
                          )
                      : undefined
                  }
                />
              );
            })
          )}
          <View style={styles.spacer} />
          <Button
            label={t(data.locale, 'closeMonthBtn')}
            variant="ghost"
            disabled={busy || !activeSpace}
            testID="personal-close-month-btn"
            onPress={() => void handleCloseMonth()}
          />
        </Card>

        <Card testID="personal-budgets-card">
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t(data.locale, 'budgetsTitle')}
          </Text>
          {budgetProgressList.map((bp, idx) => (
            <View key={bp.budgetId} style={styles.budgetRow} testID={`budget-item-${idx}`}>
              <View style={styles.budgetHeader}>
                <Text style={[styles.budgetCatText, { color: colors.text }]}>{bp.category}</Text>
                <View style={styles.budgetRight}>
                  <Amount amountMinor={bp.spentMinor} currency={bp.currency} />
                  {bp.isOverBudget ? (
                    <Text
                      style={[styles.overBudgetText, { color: colors.eugenia }]}
                      testID={`budget-over-badge-${idx}`}
                    >
                      {t(data.locale, 'overBudgetBadge')} ({bp.percentUsed}%)
                    </Text>
                  ) : (
                    <Text style={[styles.caption, { color: colors.textMuted }]}>
                      {bp.percentUsed}% of {bp.currency} {formatMinorPlain(bp.limitMinor)}
                    </Text>
                  )}
                </View>
              </View>
              <ProgressBar ratio={bp.percentUsed / 100} />
            </View>
          ))}
          <View style={styles.spacer} />
          <View style={styles.chipRow}>
            {BUDGET_CATEGORIES.map((c) => (
              <Chip
                key={c}
                label={c}
                selected={budgetCategory === c}
                testID={`budget-category-${c}`}
                onPress={() => setBudgetCategory(c)}
              />
            ))}
          </View>
          <View style={styles.spacer} />
          <Input
            label={`Limit (${spaceCurrency})`}
            value={budgetLimitText}
            onChangeText={setBudgetLimitText}
            placeholder="200.00"
            keyboardType="decimal-pad"
            testID="budget-limit-input"
          />
          <Button
            label={t(data.locale, 'addBudgetBtn')}
            variant="secondary"
            disabled={!canSaveBudget}
            disabledReason={t(data.locale, 'missingAmountReason')}
            testID="budget-save-btn"
            onPress={() => void handleSaveBudget()}
          />
        </Card>

        <Card testID="personal-carry-forward-card">
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t(data.locale, 'carryForwardTitle')}
          </Text>
          {monthSummary ? (
            <ListItem
              title={`${monthSummary.monthKey} -> ${monthSummary.nextMonthKey}`}
              subtitle={`${monthSummary.carryForwardItems.length} ${t(data.locale, 'reimbursableAwaiting')}`}
              testID="carry-forward-summary-row"
              right={
                <Amount
                  amountMinor={monthSummary.reimbursableAwaitingMinor}
                  currency={monthSummary.currency}
                />
              }
            />
          ) : null}
          {monthSummary?.carryForwardItems.map((item, idx) => (
            <ListItem
              key={item.id}
              title={item.merchant}
              subtitle={
                item.reimbursementStatus === 'reimbursed'
                  ? t(data.locale, 'reimbursableCleared')
                  : t(data.locale, 'reimbursableAwaiting')
              }
              testID={`carry-forward-item-${idx}`}
              right={<Amount amountMinor={item.amountMinor} currency={item.currency} />}
              onPress={() =>
                void onUpdateReimbursement(
                  item.id,
                  item.reimbursementStatus === 'awaiting_payment'
                    ? 'reimbursed'
                    : 'awaiting_payment'
                )
              }
            />
          ))}
        </Card>

        <Card>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>New Private Space</Text>
          <Input
            label="Space Name"
            value={newSpaceName}
            onChangeText={setNewSpaceName}
            placeholder="e.g. Side Business"
            testID="personal-new-space-input"
          />
          <Button
            label="Create Space"
            variant="secondary"
            disabled={busy || !newSpaceName.trim()}
            disabledReason="Enter a space name first"
            testID="personal-create-space-btn"
            onPress={() => void handleCreateSpace()}
          />
        </Card>
      </ScrollView>

      <FloatingActionButton
        accessibilityLabel="Add Personal Expense"
        testID="personal-fab-btn"
        onPress={() => setAddSheetOpen(true)}
      />

      <BottomSheet
        visible={addSheetOpen}
        title="Add Personal Expense"
        onClose={() => setAddSheetOpen(false)}
        testID="add-personal-entry-sheet"
      >
        <View style={styles.sheetStack} testID="add-personal-entry-card">
          <Input
            label={`Amount (${spaceCurrency})`}
            value={amountText}
            onChangeText={setAmountText}
            placeholder="0.00"
            keyboardType="decimal-pad"
            testID="personal-amount-input"
          />
          <Input
            label="Merchant or Note"
            value={merchant}
            onChangeText={setMerchant}
            placeholder="Coffee, transit, groceries..."
            testID="personal-merchant-input"
          />
          {merchantSuggestion ? (
            <View style={styles.chipRow}>
              <Chip
                label={`${t(data.locale, 'suggestedLabel')}: ${merchantSuggestion.suggestedCategory}`}
                selected={category === merchantSuggestion.suggestedCategory}
                testID="personal-merchant-suggestion"
                onPress={() => setCategory(merchantSuggestion.suggestedCategory)}
              />
            </View>
          ) : null}
          <Text style={[styles.label, { color: colors.textMuted }]}>Category</Text>
          <View style={styles.chipRow}>
            {CATEGORIES.map((c) => (
              <Chip
                key={c}
                label={c}
                selected={category === c}
                testID={`personal-category-${c}`}
                onPress={() => setCategory(c)}
              />
            ))}
          </View>
          <Toggle
            label="Reimbursable (carries forward if uncleared)"
            value={isReimbursable}
            testID="personal-reimbursable-toggle"
            onValueChange={setIsReimbursable}
          />
          {errorMsg ? (
            <Text style={[styles.error, { color: colors.negative }]}>{errorMsg}</Text>
          ) : null}
          <Button
            label="Add Personal Expense"
            disabled={!canSubmitAdd}
            disabledReason={t(data.locale, 'missingAmountReason')}
            icon={<Wallet color={colors.onPrimary} size={18} />}
            testID="personal-add-btn"
            onPress={() => void handleAddEntry()}
          />
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    padding: tokens.spacing.lg,
    paddingBottom: tokens.spacing.xxl * 3,
    gap: tokens.spacing.md,
  },
  screenTitle: {
    fontSize: tokens.typography.sizes.display,
    fontWeight: tokens.typography.weights.bold,
  },
  monthSwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthTitle: {
    fontSize: tokens.typography.sizes.title,
    fontWeight: tokens.typography.weights.bold,
  },
  ringSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.spacing.lg,
  },
  ringCopy: {
    flex: 1,
    gap: tokens.spacing.xs,
    alignItems: 'flex-start',
  },
  caption: {
    fontSize: tokens.typography.sizes.caption,
  },
  sectionTitle: {
    fontSize: tokens.typography.sizes.title,
    fontWeight: tokens.typography.weights.bold,
    marginBottom: tokens.spacing.sm,
  },
  label: {
    fontSize: tokens.typography.sizes.caption,
    fontWeight: tokens.typography.weights.medium,
    marginBottom: tokens.spacing.xs,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.spacing.sm,
  },
  catBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catBadgeText: {
    fontSize: tokens.typography.sizes.caption,
    fontWeight: tokens.typography.weights.bold,
  },
  spacer: {
    height: tokens.spacing.sm,
  },
  error: {
    fontSize: tokens.typography.sizes.body,
    marginTop: tokens.spacing.xs,
  },
  budgetRow: {
    marginBottom: tokens.spacing.md,
    gap: tokens.spacing.xs,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  budgetCatText: {
    fontSize: tokens.typography.sizes.body,
    fontWeight: tokens.typography.weights.semibold,
  },
  budgetRight: {
    alignItems: 'flex-end',
  },
  overBudgetText: {
    fontSize: tokens.typography.sizes.caption,
    fontWeight: tokens.typography.weights.bold,
  },
  sheetStack: {
    gap: tokens.spacing.sm,
  },
});
