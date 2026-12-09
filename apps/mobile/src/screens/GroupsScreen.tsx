import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Plus, Users } from 'lucide-react-native';
import { computeConvertedNetBalances, resolveEffectiveExpenses, simplifyDebts } from '@juvaru/core';
import {
  Amount,
  Avatar,
  AvatarStack,
  BottomSheet,
  Button,
  Card,
  Chip,
  EmptyState,
  FloatingActionButton,
  Input,
  ListItem,
  Toggle,
  tokens,
  useTheme,
} from '@juvaru/ui';
import { ScreenHeader } from '../components/ScreenHeader';
import type { GroupMode } from '../data/localDb';
import { t, type AppLocale } from '../i18n';
import type { AppDataSnapshot, Route } from '../types/navigation';
import { formatMinorPlain } from '../utils/formatting';

export interface GroupsScreenProps {
  data: AppDataSnapshot;
  selectedGroupId: string | null;
  onSelectGroup: (groupId: string | null) => void;
  onCreateGroup: (
    name: string,
    extraMemberNames: string[],
    groupMode: GroupMode,
    tripCurrency: string | null
  ) => Promise<void>;
  onUpdateGroupMode: (
    groupId: string,
    groupMode: GroupMode,
    tripCurrency: string | null
  ) => Promise<void>;
  onAddMember: (groupId: string, displayName: string) => Promise<void>;
  onRemoveMember: (memberId: string) => Promise<void>;
  onArchiveGroup: (groupId: string) => Promise<void>;
  onCreateBalanceLink: (params: {
    groupId: string;
    title: string;
    currency: string;
    summary: Array<{ fromName: string; toName: string; amountMinor: number }>;
  }) => Promise<void>;
  onRevokeBalanceLink: (id: string) => Promise<void>;
  onToggleRecurringRule: (id: string, active: boolean) => Promise<void>;
  onRunDueRecurring: () => Promise<number>;
  onImportSplitwiseCsv: (
    groupId: string,
    csvText: string
  ) => Promise<{ imported: number; warnings: string[] }>;
  onNavigate: (route: Route) => void;
}

function buildSampleSplitwiseCsv(currency: string): string {
  return [
    'Date,Description,Category,Cost,Currency,You,Sam',
    `2026-12-01,Train Tickets,Travel,40.00,${currency},20.00,-20.00`,
    `2026-12-02,Museum Pass,Entertainment,30.00,${currency},-15.00,15.00`,
  ].join('\n');
}

const GROUP_MODES: ReadonlyArray<{
  readonly id: GroupMode;
  readonly key: 'groupModeStandard' | 'groupModeHousehold' | 'groupModeTrip';
}> = [
  { id: 'standard', key: 'groupModeStandard' },
  { id: 'household', key: 'groupModeHousehold' },
  { id: 'trip', key: 'groupModeTrip' },
];

function groupModeLabel(locale: AppLocale, mode: GroupMode): string {
  if (mode === 'household') return t(locale, 'groupModeHousehold');
  if (mode === 'trip') return t(locale, 'groupModeTrip');
  return t(locale, 'groupModeStandard');
}

export function GroupsScreen({
  data,
  selectedGroupId,
  onSelectGroup,
  onCreateGroup,
  onUpdateGroupMode,
  onAddMember,
  onRemoveMember,
  onArchiveGroup,
  onCreateBalanceLink,
  onRevokeBalanceLink,
  onToggleRecurringRule,
  onRunDueRecurring,
  onImportSplitwiseCsv,
  onNavigate,
}: GroupsScreenProps) {
  const { colors } = useTheme();
  const [createSheetOpen, setCreateSheetOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [pickedFriendIds, setPickedFriendIds] = useState<string[]>([]);
  const [extraMemberInput, setExtraMemberInput] = useState('');
  const [customMemberNames, setCustomMemberNames] = useState<string[]>([]);
  const [newGroupMode, setNewGroupMode] = useState<GroupMode>('standard');
  const [newTripCurrency, setNewTripCurrency] = useState(data.homeCurrency);
  const [detailTripCurrency, setDetailTripCurrency] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [csvText, setCsvText] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selectedGroup = data.groups.find((g) => g.id === selectedGroupId) ?? null;

  const togglePickedFriend = (friendId: string) => {
    setPickedFriendIds((prev) =>
      prev.includes(friendId) ? prev.filter((id) => id !== friendId) : [...prev, friendId]
    );
  };

  const handleAddInlineMemberName = () => {
    const clean = extraMemberInput.trim();
    if (!clean) return;
    if (!customMemberNames.some((n) => n.toLowerCase() === clean.toLowerCase())) {
      setCustomMemberNames((prev) => [...prev, clean]);
    }
    setExtraMemberInput('');
  };

  const handleCreate = async () => {
    if (!groupName.trim()) return;
    setBusy(true);
    try {
      const friendNames = pickedFriendIds
        .map((id) => data.friends.find((f) => f.id === id)?.displayName)
        .filter((n): n is string => Boolean(n));
      const pendingInline = extraMemberInput.trim() ? [extraMemberInput.trim()] : [];
      const extras = Array.from(new Set([...friendNames, ...customMemberNames, ...pendingInline]));
      const cleanTripCur =
        newGroupMode === 'trip' ? newTripCurrency.trim().toUpperCase() || data.homeCurrency : null;
      await onCreateGroup(groupName.trim(), extras, newGroupMode, cleanTripCur);
      setGroupName('');
      setPickedFriendIds([]);
      setCustomMemberNames([]);
      setExtraMemberInput('');
      setNewGroupMode('standard');
      setNewTripCurrency(data.homeCurrency);
      setCreateSheetOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const handleAddMember = async () => {
    if (!selectedGroup || !newMemberName.trim()) return;
    setBusy(true);
    try {
      await onAddMember(selectedGroup.id, newMemberName.trim());
      setNewMemberName('');
    } finally {
      setBusy(false);
    }
  };

  if (selectedGroup) {
    const members = data.groupMembers.filter((m) => m.groupId === selectedGroup.id);
    const nameMap = new Map<string, string>();
    for (const m of members) {
      const key = m.userId ?? m.id;
      nameMap.set(key, m.displayName);
    }
    nameMap.set(data.currentUserId, data.currentUserName);

    const groupEntries = data.ledgerEntries.filter((e) => e.groupId === selectedGroup.id);
    const displayCurrency =
      selectedGroup.groupMode === 'trip' && selectedGroup.tripCurrency
        ? selectedGroup.tripCurrency
        : data.homeCurrency;
    const balances = computeConvertedNetBalances(groupEntries, displayCurrency);
    const groupLinks = data.balanceLinks.filter((l) => l.groupId === selectedGroup.id);
    const groupRecurring = data.recurringRules.filter((r) => r.groupId === selectedGroup.id);
    let transfers: ReturnType<typeof simplifyDebts> = [];
    try {
      transfers = simplifyDebts(balances);
    } catch {
      transfers = [];
    }
    const resolvedExpenses = resolveEffectiveExpenses(groupEntries)
      .filter((r) => !r.isDeleted)
      .reverse();
    const totalGroupSpendMinor = resolvedExpenses.reduce(
      (acc, r) => acc + r.effectiveEntry.amountMinor,
      0
    );
    const pickableFriends = data.friends.filter(
      (f) => !members.some((m) => m.displayName.toLowerCase() === f.displayName.toLowerCase())
    );

    return (
      <View style={styles.root} testID="group-detail-screen">
        <ScreenHeader
          title={selectedGroup.name}
          subtitle={`${members.length} members • ${groupModeLabel(data.locale, selectedGroup.groupMode)}${
            selectedGroup.groupMode === 'trip' && selectedGroup.tripCurrency
              ? ` (${selectedGroup.tripCurrency})`
              : ''
          }${selectedGroup.archivedAt ? ' • Archived' : ''}`}
          onBack={() => onSelectGroup(null)}
        />
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.actionsRow}>
            <Button
              label="Add Expense"
              style={styles.flexBtn}
              icon={<Plus color={colors.onPrimary} size={18} />}
              testID="group-add-expense-btn"
              onPress={() =>
                onNavigate({ name: 'addExpense', defaultGroupId: selectedGroup.id })
              }
            />
            <Button
              label="Settle Up"
              variant="secondary"
              style={styles.flexBtn}
              testID="group-settle-up-btn"
              onPress={() => onNavigate({ name: 'settleUp', groupId: selectedGroup.id })}
            />
          </View>

          <Card testID="group-simplified-debts-card">
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Simplified Debts</Text>
            {transfers.length === 0 ? (
              <Text style={[styles.muted, { color: colors.textMuted }]}>
                {`All settled up in ${displayCurrency}.`}
              </Text>
            ) : (
              transfers.map((tr, idx) => {
                const fromName = nameMap.get(tr.from) ?? tr.from;
                const toName = nameMap.get(tr.to) ?? tr.to;
                return (
                  <ListItem
                    key={`${tr.from}-${tr.to}-${idx}`}
                    title={`${fromName} pays ${toName}`}
                    subtitle="Tap to record settlement"
                    testID={`group-transfer-${idx}`}
                    right={
                      <Amount
                        amountMinor={tr.amountMinor}
                        currency={displayCurrency}
                        direction="neutral"
                      />
                    }
                    onPress={() =>
                      onNavigate({
                        name: 'settleUp',
                        groupId: selectedGroup.id,
                        fromId: tr.from,
                        toId: tr.to,
                        suggestedAmountMinor: tr.amountMinor,
                        currency: displayCurrency,
                      })
                    }
                  />
                );
              })
            )}
          </Card>

          <Card testID="group-expenses-card">
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Group Expenses</Text>
            {resolvedExpenses.length === 0 ? (
              <EmptyState
                title="No group expenses yet"
                description="Tap Add Expense to record and split with members."
              />
            ) : (
              resolvedExpenses.map((res, idx) => (
                <ListItem
                  key={res.rootId}
                  title={res.effectiveEntry.description}
                  subtitle={`Split: ${res.effectiveEntry.splitType ?? 'equal'}${res.isDisputed ? ' • DISPUTED' : ''}`}
                  testID={`group-expense-item-${idx}`}
                  right={
                    <Amount
                      amountMinor={res.effectiveEntry.amountMinor}
                      currency={res.effectiveEntry.currency}
                    />
                  }
                  onPress={() => onNavigate({ name: 'expenseDetail', rootEntryId: res.rootId })}
                />
              ))
            )}
          </Card>

          <Card testID="group-members-card">
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Members</Text>
            {members.map((m, idx) => {
              const key = m.userId ?? m.id;
              const bal = balances[key] ?? 0;
              return (
                <ListItem
                  key={m.id}
                  title={m.displayName}
                  subtitle={m.userId ? m.role : 'Placeholder member'}
                  left={<Avatar name={m.displayName} />}
                  testID={`group-member-item-${idx}`}
                  right={
                    <View style={styles.memberRight}>
                      <Amount
                        amountMinor={bal}
                        currency={displayCurrency}
                        direction={bal > 0 ? 'owed' : bal < 0 ? 'owe' : 'neutral'}
                        label={bal === 0 ? 'settled' : undefined}
                      />
                      {m.role !== 'owner' ? (
                        <Button
                          label="Remove"
                          variant="ghost"
                          testID={`group-remove-member-${idx}`}
                          onPress={() => void onRemoveMember(m.id)}
                        />
                      ) : null}
                    </View>
                  }
                />
              );
            })}
            {pickableFriends.length > 0 ? (
              <View style={styles.chipRow}>
                {pickableFriends.map((f) => (
                  <Chip
                    key={f.id}
                    label={`+ ${f.displayName}`}
                    testID={`group-quick-add-friend-${f.id}`}
                    onPress={() => void onAddMember(selectedGroup.id, f.displayName)}
                  />
                ))}
              </View>
            ) : null}
            <View style={styles.inlineForm}>
              <Input
                label="Add Member (or placeholder)"
                value={newMemberName}
                onChangeText={setNewMemberName}
                placeholder="e.g. Alex"
                testID="group-add-member-input"
              />
              <Button
                label="Add Member"
                variant="secondary"
                disabled={busy || !newMemberName.trim()}
                disabledReason="Enter a member name first"
                testID="group-add-member-btn"
                onPress={() => void handleAddMember()}
              />
            </View>
          </Card>

          <Card testID="group-mode-card">
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t(data.locale, 'groupModeTitle')}
            </Text>
            <View style={styles.chipRow}>
              {GROUP_MODES.map((m) => (
                <Chip
                  key={m.id}
                  label={t(data.locale, m.key)}
                  selected={selectedGroup.groupMode === m.id}
                  testID={`group-mode-${m.id}`}
                  onPress={() => {
                    const nextCur =
                      m.id === 'trip'
                        ? detailTripCurrency.trim().toUpperCase() ||
                          selectedGroup.tripCurrency ||
                          data.homeCurrency
                        : null;
                    void onUpdateGroupMode(selectedGroup.id, m.id, nextCur);
                  }}
                />
              ))}
            </View>
            {selectedGroup.groupMode === 'trip' ? (
              <View style={styles.inlineForm}>
                <Input
                  label="Trip Currency (ISO)"
                  value={detailTripCurrency || selectedGroup.tripCurrency || data.homeCurrency}
                  onChangeText={setDetailTripCurrency}
                  placeholder="EUR"
                  testID="group-trip-currency-input"
                />
                <Button
                  label="Apply Trip Currency"
                  variant="secondary"
                  testID="group-trip-currency-apply-btn"
                  onPress={() => {
                    const clean =
                      detailTripCurrency.trim().toUpperCase() ||
                      selectedGroup.tripCurrency ||
                      data.homeCurrency;
                    void onUpdateGroupMode(selectedGroup.id, 'trip', clean);
                  }}
                />
                <ListItem
                  title={`Trip Spend Summary (${displayCurrency})`}
                  subtitle={`${resolvedExpenses.length} expense(s)`}
                  testID="group-trip-summary"
                  right={<Amount amountMinor={totalGroupSpendMinor} currency={displayCurrency} />}
                />
              </View>
            ) : null}
            {selectedGroup.groupMode === 'household' ? (
              <ListItem
                title="Household Utilities & Recurring"
                subtitle={`${groupRecurring.filter((r) => r.active).length} active recurring • ${resolvedExpenses.length} expense(s)`}
                testID="group-household-summary"
                right={<Amount amountMinor={totalGroupSpendMinor} currency={displayCurrency} />}
              />
            ) : null}
          </Card>

          <Card testID="group-balance-links-card">
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t(data.locale, 'balanceLinksTitle')}
            </Text>
            <Button
              label={t(data.locale, 'readonlyLinkBtn')}
              variant="secondary"
              disabled={busy}
              testID="group-create-link-btn"
              onPress={() => {
                const summary = transfers.map((tr) => ({
                  fromName: nameMap.get(tr.from) ?? tr.from,
                  toName: nameMap.get(tr.to) ?? tr.to,
                  amountMinor: tr.amountMinor,
                }));
                void onCreateBalanceLink({
                  groupId: selectedGroup.id,
                  title: selectedGroup.name,
                  currency: displayCurrency,
                  summary,
                });
              }}
            />
            {groupLinks.map((lnk, idx) => (
              <ListItem
                key={lnk.id}
                title={`https://juvaru.app/s/${lnk.shareToken}`}
                subtitle={lnk.revokedAtMs ? 'Revoked' : 'Read-only active'}
                testID={`balance-link-item-${idx}`}
                right={
                  !lnk.revokedAtMs ? (
                    <Button
                      label={t(data.locale, 'readonlyLinkRevokeBtn')}
                      variant="ghost"
                      testID={`balance-link-revoke-${idx}`}
                      onPress={() => void onRevokeBalanceLink(lnk.id)}
                    />
                  ) : undefined
                }
              />
            ))}
          </Card>

          <Card testID="group-recurring-card">
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t(data.locale, 'recurringRulesTitle')}
            </Text>
            {groupRecurring.length === 0 ? (
              <Text style={[styles.muted, { color: colors.textMuted }]}>
                No recurring rules for this group yet.
              </Text>
            ) : (
              groupRecurring.map((rule, idx) => (
                <View key={rule.id} style={styles.recurringRow} testID={`group-recurring-item-${idx}`}>
                  <Toggle
                    label={`${rule.description} (${rule.frequency})`}
                    description={`${rule.currency} ${(rule.amountMinor / 100).toFixed(2)}`}
                    value={rule.active}
                    testID={`group-recurring-toggle-${idx}`}
                    onValueChange={(next) => void onToggleRecurringRule(rule.id, next)}
                  />
                </View>
              ))
            )}
            <View style={styles.inlineForm}>
              <Button
                label={t(data.locale, 'runDueRecurringBtn')}
                variant="secondary"
                disabled={busy}
                testID="group-run-recurring-btn"
                onPress={() => void onRunDueRecurring()}
              />
            </View>
          </Card>

          <Card testID="group-splitwise-import-card">
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t(data.locale, 'splitwiseImportTitle')}
            </Text>
            <Input
              label="Splitwise CSV"
              value={csvText}
              onChangeText={setCsvText}
              placeholder={`Date,Description,Category,Cost,${displayCurrency},You,Sam`}
              multiline
              numberOfLines={4}
              testID="splitwise-csv-input"
            />
            <View style={styles.actionsRow}>
              <Button
                label={t(data.locale, 'splitwiseLoadSampleBtn')}
                variant="secondary"
                style={styles.flexBtn}
                testID="splitwise-load-sample-btn"
                onPress={() => {
                  setCsvText(buildSampleSplitwiseCsv(displayCurrency));
                  setImportStatus(null);
                }}
              />
              <Button
                label={t(data.locale, 'splitwiseImportBtn')}
                variant="secondary"
                style={styles.flexBtn}
                disabled={busy || !csvText.trim()}
                disabledReason="Paste CSV rows or load the sample first"
                testID="splitwise-import-btn"
                onPress={async () => {
                  setBusy(true);
                  try {
                    const res = await onImportSplitwiseCsv(selectedGroup.id, csvText);
                    setImportStatus(
                      `Imported ${res.imported} expense(s)${
                        res.warnings.length > 0 ? ` (${res.warnings.length} warning)` : ''
                      }.`
                    );
                    if (res.imported > 0) setCsvText('');
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </View>
            {importStatus ? (
              <Text style={[styles.muted, { color: colors.positive }]} testID="splitwise-import-status">
                {importStatus}
              </Text>
            ) : null}
          </Card>

          {!selectedGroup.archivedAt ? (
            <Button
              label="Archive Group"
              variant="ghost"
              testID="archive-group-btn"
              onPress={() => {
                void onArchiveGroup(selectedGroup.id);
                onSelectGroup(null);
              }}
            />
          ) : null}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.listContainer} testID="groups-screen">
        <Text style={[styles.screenTitle, { color: colors.text }]}>
          {t(data.locale, 'navGroups')}
        </Text>

        {data.groups.length === 0 ? (
          <Card>
            <EmptyState
              title="No groups yet"
              description="Create a group for trips, households, or shared bills."
              testID="groups-empty-state"
              action={
                <Button
                  label="Create Group"
                  icon={<Users color={colors.onPrimary} size={18} />}
                  testID="groups-empty-create-btn"
                  onPress={() => setCreateSheetOpen(true)}
                />
              }
            />
          </Card>
        ) : (
          <View style={styles.groupCardsStack} testID="groups-list-card">
            {data.groups.map((g, idx) => {
              const members = data.groupMembers.filter((m) => m.groupId === g.id);
              const memberNames = members.map((m) => m.displayName);
              const entries = data.ledgerEntries.filter((e) => e.groupId === g.id);
              const cur = g.groupMode === 'trip' && g.tripCurrency ? g.tripCurrency : data.homeCurrency;
              const myBal = computeConvertedNetBalances(entries, cur)[data.currentUserId] ?? 0;
              const chipBg =
                myBal > 0
                  ? colors.positiveSoft
                  : myBal < 0
                  ? colors.eugeniaSoft
                  : colors.primarySoft;
              const chipFg =
                myBal > 0
                  ? colors.positive
                  : myBal < 0
                  ? colors.eugenia
                  : colors.primarySoftText;
              const chipText =
                myBal > 0
                  ? `Owed +${cur} ${formatMinorPlain(myBal)}`
                  : myBal < 0
                  ? `Owe −${cur} ${formatMinorPlain(Math.abs(myBal))}`
                  : 'Settled';

              return (
                <Pressable
                  key={g.id}
                  testID={`group-item-${idx}`}
                  onPress={() => onSelectGroup(g.id)}
                >
                  <Card style={styles.groupCard}>
                    <View style={styles.groupTopRow}>
                      <View style={styles.groupTitleCopy}>
                        <Text style={[styles.groupTitle, { color: colors.text }]}>{g.name}</Text>
                        <Text style={[styles.groupMeta, { color: colors.textMuted }]}>
                          {`${members.length} members • ${groupModeLabel(data.locale, g.groupMode)}${
                            g.groupMode === 'trip' && g.tripCurrency ? ` (${g.tripCurrency})` : ''
                          }${g.archivedAt ? ' • Archived' : ''}`}
                        </Text>
                      </View>
                      <View style={[styles.balanceChip, { backgroundColor: chipBg }]}>
                        <Text style={[styles.balanceChipText, { color: chipFg }]}>{chipText}</Text>
                      </View>
                    </View>
                    <AvatarStack
                      names={memberNames.length > 0 ? memberNames : [g.name]}
                      testID={`group-avatars-${idx}`}
                    />
                  </Card>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <FloatingActionButton
        accessibilityLabel="Create Group"
        testID="groups-fab-btn"
        onPress={() => setCreateSheetOpen(true)}
      />

      <BottomSheet
        visible={createSheetOpen}
        title="New Shared Group"
        onClose={() => setCreateSheetOpen(false)}
        testID="create-group-sheet"
      >
        <View style={styles.sheetStack} testID="create-group-card">
          <Input
            label="Group Name"
            value={groupName}
            onChangeText={setGroupName}
            placeholder="e.g. Montreal Trip"
            testID="group-name-input"
          />

          <Text style={[styles.muted, { color: colors.textMuted }]}>
            {t(data.locale, 'pickMembersLabel')}
          </Text>
          {data.friends.length > 0 ? (
            <View style={styles.chipRow}>
              {data.friends.map((f, idx) => (
                <Chip
                  key={f.id}
                  label={f.displayName}
                  selected={pickedFriendIds.includes(f.id)}
                  testID={`create-group-pick-friend-${idx}`}
                  onPress={() => togglePickedFriend(f.id)}
                />
              ))}
            </View>
          ) : null}

          <View style={styles.inlineMemberRow}>
            <View style={styles.flexBtn}>
              <Input
                label="Or add someone new"
                value={extraMemberInput}
                onChangeText={setExtraMemberInput}
                placeholder="e.g. Sam"
                testID="group-members-input"
              />
            </View>
            <Button
              label="Add"
              variant="secondary"
              disabled={!extraMemberInput.trim()}
              testID="group-inline-add-member-btn"
              onPress={handleAddInlineMemberName}
            />
          </View>

          {customMemberNames.length > 0 ? (
            <View style={styles.chipRow}>
              {customMemberNames.map((name) => (
                <Chip
                  key={name}
                  label={`${name} ✕`}
                  selected
                  onPress={() =>
                    setCustomMemberNames((prev) => prev.filter((item) => item !== name))
                  }
                />
              ))}
            </View>
          ) : null}

          <Text style={[styles.muted, { color: colors.textMuted }]}>
            {t(data.locale, 'groupModeTitle')}
          </Text>
          <View style={styles.chipRow}>
            {GROUP_MODES.map((m) => (
              <Chip
                key={m.id}
                label={t(data.locale, m.key)}
                selected={newGroupMode === m.id}
                testID={`create-group-mode-${m.id}`}
                onPress={() => setNewGroupMode(m.id)}
              />
            ))}
          </View>
          {newGroupMode === 'trip' ? (
            <Input
              label="Trip Currency (ISO)"
              value={newTripCurrency}
              onChangeText={setNewTripCurrency}
              placeholder="EUR"
              testID="create-group-trip-currency-input"
            />
          ) : null}
          <Button
            label="Create Group"
            disabled={busy || !groupName.trim()}
            disabledReason={t(data.locale, 'missingGroupNameReason')}
            icon={<Users color={colors.onPrimary} size={18} />}
            testID="create-group-btn"
            onPress={() => void handleCreate()}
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
    gap: tokens.spacing.md,
  },
  listContainer: {
    padding: tokens.spacing.lg,
    paddingBottom: tokens.spacing.xxl * 3,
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
  muted: {
    fontSize: tokens.typography.sizes.caption,
  },
  groupCardsStack: {
    gap: tokens.spacing.sm,
  },
  groupCard: {
    gap: tokens.spacing.sm,
  },
  groupTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: tokens.spacing.sm,
  },
  groupTitleCopy: {
    flex: 1,
  },
  groupTitle: {
    fontSize: tokens.typography.sizes.body,
    fontWeight: tokens.typography.weights.bold,
  },
  groupMeta: {
    fontSize: tokens.typography.sizes.caption,
    marginTop: tokens.spacing.xs,
  },
  balanceChip: {
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.xs,
    borderRadius: tokens.radius.lg,
  },
  balanceChipText: {
    fontSize: tokens.typography.sizes.caption,
    fontWeight: tokens.typography.weights.bold,
    fontVariant: ['tabular-nums'],
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.spacing.sm,
    marginVertical: tokens.spacing.xs,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: tokens.spacing.sm,
  },
  flexBtn: {
    flex: 1,
  },
  inlineForm: {
    marginTop: tokens.spacing.md,
    gap: tokens.spacing.sm,
  },
  inlineMemberRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: tokens.spacing.sm,
  },
  recurringRow: {
    marginBottom: tokens.spacing.xs,
  },
  memberRight: {
    alignItems: 'flex-end',
    gap: tokens.spacing.xs,
  },
  sheetStack: {
    gap: tokens.spacing.sm,
  },
});
