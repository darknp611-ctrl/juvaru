import type { CaptureRecord, LedgerEntry } from '@juvaru/core';
import type {
  LocalConsentRecord,
  LocalFriend,
  LocalGroup,
  LocalGroupMember,
  LocalPersonalSpace,
  PersonalEntryRecord,
} from '../data/localDb';

export type MainTab = 'home' | 'groups' | 'friends' | 'personal' | 'settings';

export type Route =
  | { name: 'tabs'; tab: MainTab }
  | { name: 'auth' }
  | { name: 'captureOnboarding' }
  | { name: 'playground' }
  | {
      name: 'addExpense';
      captureId?: string;
      prefillAmountMinor?: number;
      prefillCurrency?: string;
      prefillDescription?: string;
      defaultGroupId?: string;
      defaultFriendId?: string;
      editTarget?: LedgerEntry;
    }
  | { name: 'expenseDetail'; rootEntryId: string }
  | {
      name: 'settleUp';
      groupId?: string;
      friendId?: string;
      fromId?: string;
      toId?: string;
      suggestedAmountMinor?: number;
      currency?: string;
    };

export interface AppDataSnapshot {
  readonly currentUserId: string;
  readonly currentUserName: string;
  readonly authEmail: string | null;
  readonly groups: readonly LocalGroup[];
  readonly groupMembers: readonly LocalGroupMember[];
  readonly friends: readonly LocalFriend[];
  readonly ledgerEntries: readonly LedgerEntry[];
  readonly personalSpaces: readonly LocalPersonalSpace[];
  readonly personalEntries: readonly PersonalEntryRecord[];
  readonly consents: readonly LocalConsentRecord[];
  readonly allowlist: readonly string[];
  readonly pendingOutboxCount: number;
  readonly conflictOutboxCount: number;
  readonly captures: readonly CaptureRecord[];
  readonly hasNotificationAccess: boolean;
  readonly isDebugBuild: boolean;
  readonly testPkgAllowed: boolean;
}
