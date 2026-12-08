import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Wallet } from 'lucide-react-native';
import {
  Amount,
  Button,
  Card,
  Chip,
  EmptyState,
  Input,
  ListItem,
  Toggle,
  tokens,
  useTheme,
} from '@juvaru/ui';
import type { PersonalEntryRecord } from '../data/localDb';
import type { AppDataSnapshot } from '../types/navigation';
import {
  computeUserSharedShareForMonth,
  createUuidV4,
  currentMonthKey,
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
}

const CATEGORIES = ['General', 'Food', 'Transport', 'Utilities', 'Work'] as const;

export function PersonalSpacesScreen({
  data,
  onAddPersonalEntry,
  onCreateSpace,
  onUpdateReimbursement,
}: PersonalSpacesScreenProps) {
  const { colors } = useTheme();
  const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(
    data.personalSpaces[0]?.id ?? null
  );
  const activeSpace =
    data.personalSpaces.find((s) => s.id === selectedSpaceId) ?? data.personalSpaces[0] ?? null;

  const [monthKey] = useState(currentMonthKey());
  const [amountText, setAmountText] = useState('');
  const [merchant, setMerchant] = useState('');
  const [category, setCategory] = useState<string>('General');
  const [isReimbursable, setIsReimbursable] = useState(false);
  const [newSpaceName, setNewSpaceName] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const spaceCurrency = activeSpace?.currency ?? 'USD';

  const spaceEntries = useMemo(
    () =>
      data.personalEntries.filter(
        (e) => (!activeSpace || e.spaceId === activeSpace.id) && e.monthKey === monthKey
      ),
    [activeSpace, data.personalEntries, monthKey]
  );

  const personalSpendMinor = useMemo(
    () =>
      spaceEntries
        .filter((e) => !e.isMonthClosing)
        .reduce((acc, e) => acc + e.amountMinor, 0),
    [spaceEntries]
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

  const combinedMonthTotalMinor = personalSpendMinor + sharedShareMinor;
  const carryForwardCount = spaceEntries.filter(
    (e) => e.isReimbursable && e.reimbursementStatus === 'awaiting_payment'
  ).length;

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
      setAmountText('');
      setMerchant('');
      setIsReimbursable(false);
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
      await onCreateSpace(newSpaceName.trim(), 'USD');
      setNewSpaceName('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} testID="personal-spaces-screen">
      <Text style={[styles.screenTitle, { color: colors.text }]}>Personal Spaces</Text>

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

      <Card testID="personal-monthly-summary-card">
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Monthly Total ({monthKey})
        </Text>
        <ListItem
          title="Personal Expenses"
          right={<Amount amountMinor={personalSpendMinor} currency={spaceCurrency} />}
        />
        <ListItem
          title="Your Share of Shared Expenses"
          right={<Amount amountMinor={sharedShareMinor} currency={spaceCurrency} />}
        />
        <ListItem
          title="Combined Personal Total"
          subtitle={`${carryForwardCount} uncleared reimbursable items`}
          testID="personal-combined-total-row"
          right={
            <Amount
              amountMinor={combinedMonthTotalMinor}
              currency={spaceCurrency}
              size="title"
              testID="personal-combined-total-amount"
            />
          }
        />
      </Card>

      <Card testID="add-personal-entry-card">
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Add Personal Expense</Text>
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
        <View style={styles.spacer} />
        <Toggle
          label="Reimbursable (carries forward if uncleared)"
          value={isReimbursable}
          testID="personal-reimbursable-toggle"
          onValueChange={setIsReimbursable}
        />
        {errorMsg ? (
          <Text style={[styles.error, { color: colors.negative }]}>{errorMsg}</Text>
        ) : null}
        <View style={styles.spacer} />
        <Button
          label="Add Personal Expense"
          disabled={busy || !activeSpace}
          icon={<Wallet color={colors.onPrimary} size={18} />}
          testID="personal-add-btn"
          onPress={() => void handleAddEntry()}
        />
      </Card>

      <Card testID="personal-entries-card">
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Entries ({monthKey})</Text>
        {spaceEntries.length === 0 ? (
          <EmptyState
            title="No personal entries this month"
            description="Personal expenses and confirmed personal captures appear privately here."
            testID="personal-empty-state"
          />
        ) : (
          spaceEntries.map((item, idx) => (
            <ListItem
              key={item.id}
              title={item.merchant}
              subtitle={`${item.category}${item.isMonthClosing ? ' • CLOSING RECORD' : ''}${
                item.isReimbursable ? ` • ${item.reimbursementStatus}` : ''
              }`}
              testID={`personal-entry-item-${idx}`}
              right={
                <Amount amountMinor={item.amountMinor} currency={item.currency} />
              }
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
          ))
        )}
        <View style={styles.spacer} />
        <Button
          label="Record Month-End Close"
          variant="secondary"
          disabled={busy || !activeSpace}
          testID="personal-close-month-btn"
          onPress={() => void handleCloseMonth()}
        />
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
          testID="personal-create-space-btn"
          onPress={() => void handleCreateSpace()}
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: tokens.spacing.lg,
    gap: tokens.spacing.md,
  },
  screenTitle: {
    fontSize: tokens.typography.sizes.display,
    fontWeight: tokens.typography.weights.bold,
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
  spacer: {
    height: tokens.spacing.sm,
  },
  error: {
    fontSize: tokens.typography.sizes.body,
    marginTop: tokens.spacing.xs,
  },
});
