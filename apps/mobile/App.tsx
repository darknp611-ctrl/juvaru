import { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  Platform,
  SafeAreaView,
  StatusBar as RNStatusBar,
  StyleSheet,
  View,
} from 'react-native';
import type { CaptureRecord, LedgerEntry } from '@juvaru/core';
import { DesignPlayground, ThemeProvider, tokens, useTheme } from '@juvaru/ui';
import { BottomNav } from './src/components/BottomNav';
import {
  addLocalGroupMember,
  appendLocalLedgerEntry,
  appendLocalPersonalEntry,
  archiveLocalGroup,
  claimLocalFriend,
  createLocalFriend,
  createLocalGroup,
  createLocalPersonalSpace,
  deleteAndAnonymizeLocalData,
  exportAllLocalData,
  getLocalAllowlist,
  getOrCreateDefaultPersonalSpace,
  listAllOutbox,
  listLocalConsents,
  listLocalFriends,
  listLocalGroupMembers,
  listLocalGroups,
  listLocalLedgerEntries,
  listLocalPersonalEntries,
  listLocalPersonalSpaces,
  recordLocalConsent,
  removeLocalGroupMember,
  setLocalAllowlist,
  updatePersonalReimbursementStatus,
  type PersonalEntryRecord,
} from './src/data/localDb';
import {
  deleteAndAnonymizeRemoteAccount,
  flushOutboxToSupabase,
  getCurrentSession,
} from './src/data/supabaseClient';
import { juvaruCapture } from './src/native/juvaruCapture';
import { AddExpenseScreen } from './src/screens/AddExpenseScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { CaptureOnboardingScreen } from './src/screens/CaptureOnboardingScreen';
import { ExpenseDetailScreen } from './src/screens/ExpenseDetailScreen';
import { FriendsScreen } from './src/screens/FriendsScreen';
import { GroupsScreen } from './src/screens/GroupsScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { PersonalSpacesScreen } from './src/screens/PersonalSpacesScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { SettleUpScreen } from './src/screens/SettleUpScreen';
import type { AppDataSnapshot, MainTab, Route } from './src/types/navigation';
import { createUuidV4, currentMonthKey } from './src/utils/formatting';

const LOCAL_USER_ID = 'local-me';
const LOCAL_USER_NAME = 'You';

const INITIAL_SNAPSHOT: AppDataSnapshot = {
  currentUserId: LOCAL_USER_ID,
  currentUserName: LOCAL_USER_NAME,
  authEmail: null,
  groups: [],
  groupMembers: [],
  friends: [],
  ledgerEntries: [],
  personalSpaces: [],
  personalEntries: [],
  consents: [],
  allowlist: [],
  pendingOutboxCount: 0,
  conflictOutboxCount: 0,
  captures: [],
  hasNotificationAccess: false,
  isDebugBuild: false,
  testPkgAllowed: false,
};

function JuvaruAppShell() {
  const { colors, scheme } = useTheme();
  const [routeStack, setRouteStack] = useState<Route[]>([{ name: 'tabs', tab: 'home' }]);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null);
  const [data, setData] = useState<AppDataSnapshot>(INITIAL_SNAPSHOT);

  const currentRoute = routeStack[routeStack.length - 1];

  const refreshAll = useCallback(async () => {
    const session = await getCurrentSession();
    const userId = session?.user?.id ?? LOCAL_USER_ID;
    const authEmail = session?.user?.email ?? null;
    await getOrCreateDefaultPersonalSpace(userId, 'USD');

    const [
      groups,
      groupMembers,
      friends,
      ledgerEntries,
      personalSpaces,
      personalEntries,
      consents,
      allowlist,
      outbox,
    ] = await Promise.all([
      listLocalGroups(),
      listLocalGroupMembers(),
      listLocalFriends(),
      listLocalLedgerEntries(),
      listLocalPersonalSpaces(),
      listLocalPersonalEntries(),
      listLocalConsents(),
      getLocalAllowlist(),
      listAllOutbox(),
    ]);

    setData({
      currentUserId: userId,
      currentUserName: authEmail ? authEmail.split('@')[0] : LOCAL_USER_NAME,
      authEmail,
      groups,
      groupMembers,
      friends,
      ledgerEntries,
      personalSpaces,
      personalEntries,
      consents,
      allowlist,
      pendingOutboxCount: outbox.filter((o) => o.status === 'PENDING').length,
      conflictOutboxCount: outbox.filter((o) => o.status === 'CONFLICT').length,
      captures: juvaruCapture.getPendingInbox(),
      hasNotificationAccess: juvaruCapture.isNotificationAccessEnabled(),
      isDebugBuild: juvaruCapture.isDebugBuild(),
      testPkgAllowed: juvaruCapture.isTestPackageAllowed(),
    });
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const navigate = (route: Route) => {
    setRouteStack((prev) => [...prev, route]);
  };

  const goBack = () => {
    setRouteStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  };

  const selectTab = (tab: MainTab) => {
    setSelectedGroupId(null);
    setSelectedFriendId(null);
    setRouteStack([{ name: 'tabs', tab }]);
  };

  const handleToggleTestPkg = (enabled: boolean) => {
    juvaruCapture.setTestPackageAllowed(enabled);
    void refreshAll();
  };

  const handleCapturePersonal = async (capture: CaptureRecord) => {
    juvaruCapture.applyDecision(capture.id, 'PERSONAL');
    const space = await getOrCreateDefaultPersonalSpace(data.currentUserId, capture.currency);
    await appendLocalPersonalEntry({
      id: createUuidV4(),
      idempotencyKey: `personal-capture-${capture.id}`,
      spaceId: space.id,
      amountMinor: capture.amountMinor,
      currency: capture.currency,
      category: 'Captured',
      merchant: capture.merchant,
      monthKey: currentMonthKey(capture.createdAtMs),
      isReimbursable: false,
      reimbursementStatus: 'none',
      isMonthClosing: false,
      createdAtMs: Date.now(),
    });
    await refreshAll();
  };

  const handleCaptureShare = (capture: CaptureRecord) => {
    navigate({
      name: 'addExpense',
      captureId: capture.id,
      prefillAmountMinor: capture.amountMinor,
      prefillCurrency: capture.currency,
      prefillDescription: capture.merchant,
    });
  };

  const handleCaptureIgnore = (captureId: string) => {
    juvaruCapture.applyDecision(captureId, 'IGNORED');
    void refreshAll();
  };

  const handleSaveExpense = async (entry: LedgerEntry, confirmedCaptureId?: string) => {
    await appendLocalLedgerEntry(entry);
    if (confirmedCaptureId) {
      juvaruCapture.applyDecision(confirmedCaptureId, 'SHARED');
    }
    await refreshAll();
  };

  const handleAppendLedger = async (entry: LedgerEntry) => {
    await appendLocalLedgerEntry(entry);
    await refreshAll();
  };

  const handleQuickAddFriend = async (displayName: string): Promise<string> => {
    const created = await createLocalFriend({
      ownerUserId: data.currentUserId,
      displayName,
    });
    await refreshAll();
    return created.id;
  };

  const handleSyncNow = async () => {
    await flushOutboxToSupabase();
    await refreshAll();
  };

  const handleDeleteAccount = async () => {
    if (data.authEmail) {
      await deleteAndAnonymizeRemoteAccount(data.currentUserId);
    }
    await deleteAndAnonymizeLocalData();
    await refreshAll();
  };

  const renderContent = () => {
    if (currentRoute.name === 'playground' && (__DEV__ || data.isDebugBuild)) {
      return <DesignPlayground onClose={goBack} />;
    }
    if (currentRoute.name === 'auth') {
      return (
        <AuthScreen
          authEmail={data.authEmail}
          onAuthChanged={refreshAll}
          onBack={goBack}
        />
      );
    }
    if (currentRoute.name === 'captureOnboarding') {
      const latestConsent = data.consents.find((c) => c.consentType === 'notification_capture');
      return (
        <CaptureOnboardingScreen
          hasNotificationAccess={data.hasNotificationAccess}
          consentGranted={latestConsent?.granted ?? false}
          onSaveConsent={async (granted) => {
            await recordLocalConsent(data.currentUserId, 'notification_capture', granted);
            await refreshAll();
          }}
          onOpenSystemSettings={() => juvaruCapture.openNotificationAccessSettings()}
          onBack={goBack}
        />
      );
    }
    if (currentRoute.name === 'addExpense') {
      return (
        <AddExpenseScreen
          data={data}
          captureId={currentRoute.captureId}
          prefillAmountMinor={currentRoute.prefillAmountMinor}
          prefillCurrency={currentRoute.prefillCurrency}
          prefillDescription={currentRoute.prefillDescription}
          defaultGroupId={currentRoute.defaultGroupId}
          defaultFriendId={currentRoute.defaultFriendId}
          editTarget={currentRoute.editTarget}
          onQuickAddFriend={handleQuickAddFriend}
          onSaveExpense={handleSaveExpense}
          onBack={goBack}
        />
      );
    }
    if (currentRoute.name === 'expenseDetail') {
      return (
        <ExpenseDetailScreen
          data={data}
          rootEntryId={currentRoute.rootEntryId}
          onAppendEntry={handleAppendLedger}
          onNavigate={navigate}
          onBack={goBack}
        />
      );
    }
    if (currentRoute.name === 'settleUp') {
      return (
        <SettleUpScreen
          data={data}
          groupId={currentRoute.groupId}
          friendId={currentRoute.friendId}
          initialFromId={currentRoute.fromId}
          initialToId={currentRoute.toId}
          suggestedAmountMinor={currentRoute.suggestedAmountMinor}
          initialCurrency={currentRoute.currency}
          onSaveSettlement={handleAppendLedger}
          onBack={goBack}
        />
      );
    }

    const activeTab: MainTab = currentRoute.name === 'tabs' ? currentRoute.tab : 'home';
    switch (activeTab) {
      case 'home':
        return (
          <HomeScreen
            data={data}
            onRefresh={() => void refreshAll()}
            onToggleTestPkg={handleToggleTestPkg}
            onCapturePersonal={(c) => void handleCapturePersonal(c)}
            onCaptureShare={handleCaptureShare}
            onCaptureIgnore={handleCaptureIgnore}
            onNavigate={navigate}
            onSyncNow={() => void handleSyncNow()}
          />
        );
      case 'groups':
        return (
          <GroupsScreen
            data={data}
            selectedGroupId={selectedGroupId}
            onSelectGroup={setSelectedGroupId}
            onCreateGroup={async (name, extraMemberNames) => {
              await createLocalGroup({
                name,
                createdBy: data.currentUserId,
                ownerDisplayName: data.currentUserName,
                extraMemberNames,
              });
              await refreshAll();
            }}
            onAddMember={async (groupId, displayName) => {
              await addLocalGroupMember(groupId, displayName);
              await refreshAll();
            }}
            onRemoveMember={async (memberId) => {
              await removeLocalGroupMember(memberId);
              await refreshAll();
            }}
            onArchiveGroup={async (groupId) => {
              await archiveLocalGroup(groupId);
              await refreshAll();
            }}
            onNavigate={navigate}
          />
        );
      case 'friends':
        return (
          <FriendsScreen
            data={data}
            selectedFriendId={selectedFriendId}
            onSelectFriend={setSelectedFriendId}
            onAddFriend={async (displayName, placeholderEmail) => {
              await createLocalFriend({
                ownerUserId: data.currentUserId,
                displayName,
                placeholderEmail,
              });
              await refreshAll();
            }}
            onClaimFriend={async (friendId, email) => {
              await claimLocalFriend(friendId, email);
              await refreshAll();
            }}
            onNavigate={navigate}
          />
        );
      case 'personal':
        return (
          <PersonalSpacesScreen
            data={data}
            onAddPersonalEntry={async (entry: PersonalEntryRecord) => {
              await appendLocalPersonalEntry(entry);
              await refreshAll();
            }}
            onCreateSpace={async (name, currency) => {
              await createLocalPersonalSpace(data.currentUserId, name, currency);
              await refreshAll();
            }}
            onUpdateReimbursement={async (entryId, status) => {
              await updatePersonalReimbursementStatus(entryId, status);
              await refreshAll();
            }}
          />
        );
      case 'settings':
        return (
          <SettingsScreen
            data={data}
            onToggleAllowlistPkg={async (pkg, enabled) => {
              const next = new Set(data.allowlist);
              if (enabled) next.add(pkg);
              else next.delete(pkg);
              await setLocalAllowlist(Array.from(next));
              await refreshAll();
            }}
            onToggleTestPkg={handleToggleTestPkg}
            onSyncNow={handleSyncNow}
            onExportData={exportAllLocalData}
            onDeleteAccount={handleDeleteAccount}
            onNavigate={navigate}
          />
        );
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.body}>{renderContent()}</View>
      {currentRoute.name === 'tabs' ? (
        <BottomNav activeTab={currentRoute.tab} onSelectTab={selectTab} />
      ) : null}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <JuvaruAppShell />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? tokens.spacing.xl) : 0,
    paddingBottom: Platform.OS === 'android' ? tokens.spacing.lg : 0,
  },
  body: {
    flex: 1,
  },
});
