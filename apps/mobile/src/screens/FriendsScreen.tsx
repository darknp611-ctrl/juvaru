import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { QrCode, UserPlus } from 'lucide-react-native';
import { computeConvertedNetBalances, resolveEffectiveExpenses } from '@juvaru/core';
import {
  Amount,
  Avatar,
  BottomSheet,
  Button,
  Card,
  EmptyState,
  FloatingActionButton,
  Input,
  ListItem,
  tokens,
  useTheme,
} from '@juvaru/ui';
import { ScreenHeader } from '../components/ScreenHeader';
import { t } from '../i18n';
import type { AppDataSnapshot, Route } from '../types/navigation';

export interface FriendsScreenProps {
  data: AppDataSnapshot;
  selectedFriendId: string | null;
  onSelectFriend: (friendId: string | null) => void;
  onAddFriend: (displayName: string, placeholderEmail?: string) => Promise<void>;
  onClaimFriend: (friendId: string, claimedEmail: string) => Promise<void>;
  onNavigate: (route: Route) => void;
}

export function FriendsScreen({
  data,
  selectedFriendId,
  onSelectFriend,
  onAddFriend,
  onClaimFriend,
  onNavigate,
}: FriendsScreenProps) {
  const { colors } = useTheme();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [claimEmail, setClaimEmail] = useState('');
  const [busy, setBusy] = useState(false);

  const selectedFriend = data.friends.find((f) => f.id === selectedFriendId) ?? null;

  const handleAdd = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      await onAddFriend(name.trim(), email.trim() || undefined);
      setName('');
      setEmail('');
      setSheetOpen(false);
    } finally {
      setBusy(false);
    }
  };

  if (selectedFriend) {
    const friendEntries = data.ledgerEntries.filter(
      (e) =>
        e.friendLinkId === selectedFriend.id ||
        e.splits.some((s) => s.participantId === selectedFriend.id) ||
        e.payers.some((p) => p.participantId === selectedFriend.id)
    );
    const balances = computeConvertedNetBalances(friendEntries, data.homeCurrency);
    const friendBal = balances[selectedFriend.id] ?? 0;
    const myPerspective = -friendBal;
    const resolved = resolveEffectiveExpenses(friendEntries)
      .filter((r) => !r.isDeleted)
      .reverse();

    return (
      <View style={styles.root} testID="friend-detail-screen">
        <ScreenHeader
          title={selectedFriend.displayName}
          subtitle={
            selectedFriend.friendUserId
              ? 'Claimed account'
              : `Placeholder${selectedFriend.placeholderEmail ? ` • ${selectedFriend.placeholderEmail}` : ''}`
          }
          onBack={() => onSelectFriend(null)}
        />
        <ScrollView contentContainerStyle={styles.container}>
          <Card>
            <View style={styles.balanceRow}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>1:1 Balance</Text>
              <Amount
                amountMinor={myPerspective}
                currency={data.homeCurrency}
                direction={myPerspective > 0 ? 'owed' : myPerspective < 0 ? 'owe' : 'neutral'}
                label={myPerspective === 0 ? 'settled' : undefined}
              />
            </View>
            <View style={styles.actionsRow}>
              <Button
                label="Add Expense"
                style={styles.flexBtn}
                testID="friend-detail-add-expense-btn"
                onPress={() =>
                  onNavigate({ name: 'addExpense', defaultFriendId: selectedFriend.id })
                }
              />
              <Button
                label="Settle Up"
                variant="secondary"
                style={styles.flexBtn}
                testID="friend-detail-settle-btn"
                onPress={() =>
                  onNavigate({
                    name: 'settleUp',
                    friendId: selectedFriend.id,
                    fromId: myPerspective < 0 ? data.currentUserId : selectedFriend.id,
                    toId: myPerspective < 0 ? selectedFriend.id : data.currentUserId,
                    suggestedAmountMinor: Math.abs(myPerspective),
                    currency: data.homeCurrency,
                  })
                }
              />
            </View>
          </Card>

          {!selectedFriend.friendUserId ? (
            <Card testID="claim-placeholder-card">
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Claim Placeholder Account
              </Text>
              <Input
                label="Friend Email"
                value={claimEmail}
                onChangeText={setClaimEmail}
                placeholder="friend@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                testID="friend-claim-email-input"
              />
              <Button
                label="Mark Claimed"
                variant="secondary"
                disabled={busy || !claimEmail.trim()}
                disabledReason="Enter the friend's email address first"
                testID="friend-claim-btn"
                onPress={async () => {
                  setBusy(true);
                  try {
                    await onClaimFriend(selectedFriend.id, claimEmail);
                    setClaimEmail('');
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </Card>
          ) : null}

          <Card testID="friend-expenses-card">
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Shared Expenses</Text>
            {resolved.length === 0 ? (
              <EmptyState
                title="No 1:1 expenses yet"
                description="Add an expense to start tracking balances together."
              />
            ) : (
              resolved.map((res, idx) => (
                <ListItem
                  key={res.rootId}
                  title={res.effectiveEntry.description}
                  subtitle={`Split: ${res.effectiveEntry.splitType ?? 'equal'}`}
                  testID={`friend-expense-item-${idx}`}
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
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.listContainer} testID="friends-screen">
        <View style={styles.topHeaderRow}>
          <Text style={[styles.screenTitle, { color: colors.text }]}>
            {t(data.locale, 'navFriends')}
          </Text>
          <Button
            label={t(data.locale, 'myIdTitle')}
            variant="ghost"
            icon={<QrCode color={colors.primary} size={18} />}
            testID="friends-my-id-btn"
            onPress={() => onNavigate({ name: 'myId' })}
          />
        </View>

        {data.friends.length === 0 ? (
          <Card>
            <EmptyState
              title="No friends added yet"
              description="Add a friend (even without an account) to track 1:1 expenses."
              testID="friends-empty-state"
              action={
                <Button
                  label="Add Friend"
                  icon={<UserPlus color={colors.onPrimary} size={18} />}
                  testID="friends-empty-add-btn"
                  onPress={() => setSheetOpen(true)}
                />
              }
            />
          </Card>
        ) : (
          <Card testID="friends-list-card">
            {data.friends.map((f, idx) => {
              const entries = data.ledgerEntries.filter(
                (e) =>
                  e.friendLinkId === f.id ||
                  e.splits.some((s) => s.participantId === f.id) ||
                  e.payers.some((p) => p.participantId === f.id)
              );
              const friendBal = computeConvertedNetBalances(entries, data.homeCurrency)[f.id] ?? 0;
              const myPerspective = -friendBal;
              return (
                <ListItem
                  key={f.id}
                  title={f.displayName}
                  subtitle={f.friendUserId ? 'Juvaru account' : 'Invited placeholder'}
                  left={<Avatar name={f.displayName} />}
                  testID={`friend-item-${idx}`}
                  right={
                    <Amount
                      amountMinor={myPerspective}
                      currency={data.homeCurrency}
                      direction={myPerspective > 0 ? 'owed' : myPerspective < 0 ? 'owe' : 'neutral'}
                      label={myPerspective === 0 ? 'settled' : undefined}
                    />
                  }
                  onPress={() => onSelectFriend(f.id)}
                />
              );
            })}
          </Card>
        )}
      </ScrollView>

      <FloatingActionButton
        accessibilityLabel="Add Friend"
        testID="friends-fab-btn"
        onPress={() => setSheetOpen(true)}
      />

      <BottomSheet
        visible={sheetOpen}
        title="Add Friend or Placeholder"
        onClose={() => setSheetOpen(false)}
        testID="add-friend-sheet"
      >
        <View style={styles.sheetStack} testID="add-friend-card">
          <Input
            label="Name"
            value={name}
            onChangeText={setName}
            placeholder="e.g. Jordan"
            testID="friend-name-input"
          />
          <Input
            label="Email (optional for placeholder)"
            value={email}
            onChangeText={setEmail}
            placeholder="jordan@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            testID="friend-email-input"
          />
          <Button
            label="Add Friend"
            disabled={busy || !name.trim()}
            disabledReason={t(data.locale, 'missingFriendNameReason')}
            icon={<UserPlus color={colors.onPrimary} size={18} />}
            testID="add-friend-btn"
            onPress={() => void handleAdd()}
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
  topHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: tokens.spacing.md,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: tokens.spacing.sm,
  },
  flexBtn: {
    flex: 1,
  },
  sheetStack: {
    gap: tokens.spacing.sm,
  },
});
