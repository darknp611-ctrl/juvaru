import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Plus, Users } from 'lucide-react-native';
import {
  computeNetBalances,
  resolveEffectiveExpenses,
  simplifyDebts,
} from '@juvaru/core';
import {
  Amount,
  Avatar,
  Button,
  Card,
  EmptyState,
  Input,
  ListItem,
  tokens,
  useTheme,
} from '@juvaru/ui';
import { ScreenHeader } from '../components/ScreenHeader';
import type { AppDataSnapshot, Route } from '../types/navigation';

export interface GroupsScreenProps {
  data: AppDataSnapshot;
  selectedGroupId: string | null;
  onSelectGroup: (groupId: string | null) => void;
  onCreateGroup: (name: string, extraMemberNames: string[]) => Promise<void>;
  onAddMember: (groupId: string, displayName: string) => Promise<void>;
  onRemoveMember: (memberId: string) => Promise<void>;
  onArchiveGroup: (groupId: string) => Promise<void>;
  onNavigate: (route: Route) => void;
}

export function GroupsScreen({
  data,
  selectedGroupId,
  onSelectGroup,
  onCreateGroup,
  onAddMember,
  onRemoveMember,
  onArchiveGroup,
  onNavigate,
}: GroupsScreenProps) {
  const { colors } = useTheme();
  const [groupName, setGroupName] = useState('');
  const [initialMembers, setInitialMembers] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [busy, setBusy] = useState(false);

  const selectedGroup = data.groups.find((g) => g.id === selectedGroupId) ?? null;

  const handleCreate = async () => {
    if (!groupName.trim()) return;
    setBusy(true);
    try {
      const extras = initialMembers
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await onCreateGroup(groupName.trim(), extras);
      setGroupName('');
      setInitialMembers('');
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
    const balances = computeNetBalances(groupEntries, 'USD');
    let transfers: ReturnType<typeof simplifyDebts> = [];
    try {
      transfers = simplifyDebts(balances);
    } catch {
      transfers = [];
    }
    const resolvedExpenses = resolveEffectiveExpenses(groupEntries)
      .filter((r) => !r.isDeleted)
      .reverse();

    return (
      <View style={styles.root} testID="group-detail-screen">
        <ScreenHeader
          title={selectedGroup.name}
          subtitle={`${members.length} members${selectedGroup.archivedAt ? ' • Archived' : ''}`}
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
                All settled up in USD.
              </Text>
            ) : (
              transfers.map((t, idx) => {
                const fromName = nameMap.get(t.from) ?? t.from;
                const toName = nameMap.get(t.to) ?? t.to;
                return (
                  <ListItem
                    key={`${t.from}-${t.to}-${idx}`}
                    title={`${fromName} pays ${toName}`}
                    subtitle="Tap to record settlement"
                    testID={`group-transfer-${idx}`}
                    right={<Amount amountMinor={t.amountMinor} currency="USD" direction="neutral" />}
                    onPress={() =>
                      onNavigate({
                        name: 'settleUp',
                        groupId: selectedGroup.id,
                        fromId: t.from,
                        toId: t.to,
                        suggestedAmountMinor: t.amountMinor,
                        currency: 'USD',
                      })
                    }
                  />
                );
              })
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
                        currency="USD"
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
                testID="group-add-member-btn"
                onPress={() => void handleAddMember()}
              />
            </View>
          </Card>

          <Card testID="group-expenses-card">
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Group Expenses</Text>
            {resolvedExpenses.length === 0 ? (
              <Text style={[styles.muted, { color: colors.textMuted }]}>
                No expenses in this group yet.
              </Text>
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
    <ScrollView contentContainerStyle={styles.container} testID="groups-screen">
      <Text style={[styles.screenTitle, { color: colors.text }]}>Groups</Text>

      <Card testID="create-group-card">
        <Text style={[styles.sectionTitle, { color: colors.text }]}>New Shared Group</Text>
        <Input
          label="Group Name"
          value={groupName}
          onChangeText={setGroupName}
          placeholder="e.g. Montreal Trip"
          testID="group-name-input"
        />
        <Input
          label="Initial Members (comma-separated)"
          value={initialMembers}
          onChangeText={setInitialMembers}
          placeholder="e.g. Sam, Maya"
          testID="group-members-input"
        />
        <Button
          label="Create Group"
          disabled={busy || !groupName.trim()}
          icon={<Users color={colors.onPrimary} size={18} />}
          testID="create-group-btn"
          onPress={() => void handleCreate()}
        />
      </Card>

      {data.groups.length === 0 ? (
        <Card>
          <EmptyState
            title="No groups yet"
            description="Create a group for trips, households, or shared bills."
            testID="groups-empty-state"
          />
        </Card>
      ) : (
        <Card testID="groups-list-card">
          {data.groups.map((g, idx) => {
            const count = data.groupMembers.filter((m) => m.groupId === g.id).length;
            const entries = data.ledgerEntries.filter((e) => e.groupId === g.id);
            const myBal = computeNetBalances(entries, 'USD')[data.currentUserId] ?? 0;
            return (
              <ListItem
                key={g.id}
                title={g.name}
                subtitle={`${count} members${g.archivedAt ? ' • Archived' : ''}`}
                left={<Avatar name={g.name} />}
                testID={`group-item-${idx}`}
                right={
                  <Amount
                    amountMinor={myBal}
                    currency="USD"
                    direction={myBal > 0 ? 'owed' : myBal < 0 ? 'owe' : 'neutral'}
                    label={myBal === 0 ? 'settled' : undefined}
                  />
                }
                onPress={() => onSelectGroup(g.id)}
              />
            );
          })}
        </Card>
      )}
    </ScrollView>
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
    fontSize: tokens.typography.sizes.body,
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
  memberRight: {
    alignItems: 'flex-end',
    gap: tokens.spacing.xs,
  },
});
