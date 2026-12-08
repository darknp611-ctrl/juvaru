import * as SQLite from 'expo-sqlite';
import {
  DEFAULT_WALLET_ALLOWLIST,
  enqueueOutbox,
  reconcileOutboxItem,
  type LedgerEntry,
  type OutboxMutation,
  type SyncTransportResult,
} from '@juvaru/core';
import { createUuidV4 } from '../utils/formatting';
import { getOrCreateDatabaseKey } from './keystore';

export interface LocalGroup {
  readonly id: string;
  readonly name: string;
  readonly createdBy: string;
  readonly archivedAt: number | null;
  readonly createdAtMs: number;
}

export interface LocalGroupMember {
  readonly id: string;
  readonly groupId: string;
  readonly userId: string | null;
  readonly displayName: string;
  readonly role: 'owner' | 'member';
  readonly leftAtMs: number | null;
  readonly joinedAtMs: number;
}

export interface LocalFriend {
  readonly id: string;
  readonly ownerUserId: string;
  readonly friendUserId: string | null;
  readonly displayName: string;
  readonly placeholderEmail: string | null;
  readonly claimedAtMs: number | null;
  readonly createdAtMs: number;
}

export interface LocalPersonalSpace {
  readonly id: string;
  readonly ownerUserId: string;
  readonly name: string;
  readonly currency: string;
  readonly createdAtMs: number;
}

export interface PersonalEntryRecord {
  readonly id: string;
  readonly idempotencyKey: string;
  readonly spaceId: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly category: string;
  readonly merchant: string;
  readonly monthKey: string;
  readonly isReimbursable: boolean;
  readonly reimbursementStatus: 'none' | 'awaiting_payment' | 'reimbursed';
  readonly isMonthClosing: boolean;
  readonly createdAtMs: number;
}

export interface LocalConsentRecord {
  readonly id: string;
  readonly userId: string;
  readonly consentType: string;
  readonly granted: boolean;
  readonly recordedAtMs: number;
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function initSchema(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS local_groups (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      created_by TEXT NOT NULL,
      archived_at INTEGER,
      created_at_ms INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS local_group_members (
      id TEXT PRIMARY KEY NOT NULL,
      group_id TEXT NOT NULL,
      user_id TEXT,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'member',
      left_at_ms INTEGER,
      joined_at_ms INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS local_friends (
      id TEXT PRIMARY KEY NOT NULL,
      owner_user_id TEXT NOT NULL,
      friend_user_id TEXT,
      display_name TEXT NOT NULL,
      placeholder_email TEXT,
      claimed_at_ms INTEGER,
      created_at_ms INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS local_ledger_entries (
      id TEXT PRIMARY KEY NOT NULL,
      idempotency_key TEXT NOT NULL UNIQUE,
      kind TEXT NOT NULL,
      target_entry_id TEXT,
      group_id TEXT,
      friend_link_id TEXT,
      created_by TEXT NOT NULL,
      amount_minor INTEGER NOT NULL,
      currency TEXT NOT NULL,
      exchange_rate_micros INTEGER NOT NULL,
      split_type TEXT,
      payers_json TEXT NOT NULL,
      splits_json TEXT NOT NULL,
      description TEXT NOT NULL,
      version INTEGER NOT NULL,
      created_at_ms INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS local_personal_spaces (
      id TEXT PRIMARY KEY NOT NULL,
      owner_user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      currency TEXT NOT NULL,
      created_at_ms INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS local_personal_entries (
      id TEXT PRIMARY KEY NOT NULL,
      idempotency_key TEXT NOT NULL UNIQUE,
      space_id TEXT NOT NULL,
      amount_minor INTEGER NOT NULL,
      currency TEXT NOT NULL,
      category TEXT NOT NULL,
      merchant TEXT NOT NULL,
      month_key TEXT NOT NULL,
      is_reimbursable INTEGER NOT NULL DEFAULT 0,
      reimbursement_status TEXT NOT NULL DEFAULT 'none',
      is_month_closing INTEGER NOT NULL DEFAULT 0,
      created_at_ms INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS local_consent_records (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      consent_type TEXT NOT NULL,
      granted INTEGER NOT NULL,
      recorded_at_ms INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS local_app_settings (
      key TEXT PRIMARY KEY NOT NULL,
      value_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sync_outbox (
      id TEXT PRIMARY KEY NOT NULL,
      idempotency_key TEXT NOT NULL UNIQUE,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      expected_version INTEGER NOT NULL,
      payload_json TEXT NOT NULL,
      status TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      last_error TEXT,
      created_at_ms INTEGER NOT NULL,
      updated_at_ms INTEGER NOT NULL
    );
  `);

  // Safe migration if local_friends already existed without claimed_at_ms
  try {
    await db.execAsync(`ALTER TABLE local_friends ADD COLUMN claimed_at_ms INTEGER;`);
  } catch {
    // Column already exists
  }
}

export async function getLocalDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const key = await getOrCreateDatabaseKey();
      const db = await SQLite.openDatabaseAsync('juvaru_local.db');
      await db.execAsync(`PRAGMA key = '${key}';`);
      await initSchema(db);
      return db;
    })();
  }
  return dbPromise;
}

export async function appendLocalLedgerEntry(entry: LedgerEntry): Promise<void> {
  const db = await getLocalDb();
  const outboxItem: OutboxMutation<LedgerEntry> = {
    id: `outbox-${entry.id}`,
    idempotencyKey: entry.idempotencyKey,
    entityType: 'ledger_entry',
    entityId: entry.id,
    expectedVersion: Math.max(0, entry.version - 1),
    payload: entry,
    status: 'PENDING',
    attempts: 0,
    lastError: null,
    createdAtMs: entry.createdAtMs,
    updatedAtMs: entry.createdAtMs,
  };

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT OR IGNORE INTO local_ledger_entries (
        id, idempotency_key, kind, target_entry_id, group_id, friend_link_id,
        created_by, amount_minor, currency, exchange_rate_micros, split_type,
        payers_json, splits_json, description, version, created_at_ms
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        entry.id,
        entry.idempotencyKey,
        entry.kind,
        entry.targetEntryId ?? null,
        entry.groupId ?? null,
        entry.friendLinkId ?? null,
        entry.createdBy,
        entry.amountMinor,
        entry.currency,
        entry.exchangeRateMicros,
        entry.splitType ?? null,
        JSON.stringify(entry.payers),
        JSON.stringify(entry.splits),
        entry.description,
        entry.version,
        entry.createdAtMs,
      ]
    );

    const existingRows = await db.getAllAsync<{
      id: string;
      idempotency_key: string;
      entity_type: OutboxMutation['entityType'];
      entity_id: string;
      expected_version: number;
      payload_json: string;
      status: OutboxMutation['status'];
      attempts: number;
      last_error: string | null;
      created_at_ms: number;
      updated_at_ms: number;
    }>(`SELECT * FROM sync_outbox`);

    const existingQueue: OutboxMutation<LedgerEntry>[] = existingRows.map((r) => ({
      id: r.id,
      idempotencyKey: r.idempotency_key,
      entityType: r.entity_type,
      entityId: r.entity_id,
      expectedVersion: r.expected_version,
      payload: JSON.parse(r.payload_json) as LedgerEntry,
      status: r.status,
      attempts: r.attempts,
      lastError: r.last_error,
      createdAtMs: r.created_at_ms,
      updatedAtMs: r.updated_at_ms,
    }));

    const nextQueue = enqueueOutbox(existingQueue, outboxItem);
    if (nextQueue.length > existingQueue.length) {
      await db.runAsync(
        `INSERT INTO sync_outbox (
          id, idempotency_key, entity_type, entity_id, expected_version,
          payload_json, status, attempts, last_error, created_at_ms, updated_at_ms
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          outboxItem.id,
          outboxItem.idempotencyKey,
          outboxItem.entityType,
          outboxItem.entityId,
          outboxItem.expectedVersion,
          JSON.stringify(outboxItem.payload),
          outboxItem.status,
          outboxItem.attempts,
          outboxItem.lastError ?? null,
          outboxItem.createdAtMs,
          outboxItem.updatedAtMs,
        ]
      );
    }
  });
}

export async function listLocalLedgerEntries(): Promise<LedgerEntry[]> {
  const db = await getLocalDb();
  const rows = await db.getAllAsync<{
    id: string;
    idempotency_key: string;
    kind: LedgerEntry['kind'];
    target_entry_id: string | null;
    group_id: string | null;
    friend_link_id: string | null;
    created_by: string;
    amount_minor: number;
    currency: string;
    exchange_rate_micros: number;
    split_type: LedgerEntry['splitType'];
    payers_json: string;
    splits_json: string;
    description: string;
    version: number;
    created_at_ms: number;
  }>(`SELECT * FROM local_ledger_entries ORDER BY created_at_ms ASC`);

  return rows.map((r) => ({
    id: r.id,
    idempotencyKey: r.idempotency_key,
    kind: r.kind,
    targetEntryId: r.target_entry_id,
    groupId: r.group_id,
    friendLinkId: r.friend_link_id,
    createdBy: r.created_by,
    amountMinor: r.amount_minor,
    currency: r.currency,
    exchangeRateMicros: r.exchange_rate_micros,
    splitType: r.split_type,
    payers: JSON.parse(r.payers_json) as LedgerEntry['payers'],
    splits: JSON.parse(r.splits_json) as LedgerEntry['splits'],
    description: r.description,
    version: r.version,
    createdAtMs: r.created_at_ms,
  }));
}

export async function createLocalGroup(params: {
  name: string;
  createdBy: string;
  ownerDisplayName: string;
  extraMemberNames?: readonly string[];
}): Promise<LocalGroup> {
  const db = await getLocalDb();
  const now = Date.now();
  const group: LocalGroup = {
    id: createUuidV4(),
    name: params.name.trim(),
    createdBy: params.createdBy,
    archivedAt: null,
    createdAtMs: now,
  };

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO local_groups (id, name, created_by, archived_at, created_at_ms) VALUES (?, ?, ?, NULL, ?)`,
      [group.id, group.name, group.createdBy, group.createdAtMs]
    );
    await db.runAsync(
      `INSERT INTO local_group_members (id, group_id, user_id, display_name, role, left_at_ms, joined_at_ms)
       VALUES (?, ?, ?, ?, 'owner', NULL, ?)`,
      [createUuidV4(), group.id, params.createdBy, params.ownerDisplayName, now]
    );
    for (const memberName of params.extraMemberNames ?? []) {
      const trimmed = memberName.trim();
      if (!trimmed) continue;
      await db.runAsync(
        `INSERT INTO local_group_members (id, group_id, user_id, display_name, role, left_at_ms, joined_at_ms)
         VALUES (?, ?, NULL, ?, 'member', NULL, ?)`,
        [createUuidV4(), group.id, trimmed, now]
      );
    }
  });

  return group;
}

export async function listLocalGroups(): Promise<LocalGroup[]> {
  const db = await getLocalDb();
  const rows = await db.getAllAsync<{
    id: string;
    name: string;
    created_by: string;
    archived_at: number | null;
    created_at_ms: number;
  }>(`SELECT * FROM local_groups ORDER BY created_at_ms DESC`);

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    createdBy: r.created_by,
    archivedAt: r.archived_at,
    createdAtMs: r.created_at_ms,
  }));
}

export async function archiveLocalGroup(groupId: string): Promise<void> {
  const db = await getLocalDb();
  await db.runAsync(`UPDATE local_groups SET archived_at = ? WHERE id = ?`, [Date.now(), groupId]);
}

export async function listLocalGroupMembers(groupId?: string): Promise<LocalGroupMember[]> {
  const db = await getLocalDb();
  const rows = groupId
    ? await db.getAllAsync<{
        id: string;
        group_id: string;
        user_id: string | null;
        display_name: string;
        role: 'owner' | 'member';
        left_at_ms: number | null;
        joined_at_ms: number;
      }>(
        `SELECT * FROM local_group_members WHERE group_id = ? AND left_at_ms IS NULL ORDER BY joined_at_ms ASC`,
        [groupId]
      )
    : await db.getAllAsync<{
        id: string;
        group_id: string;
        user_id: string | null;
        display_name: string;
        role: 'owner' | 'member';
        left_at_ms: number | null;
        joined_at_ms: number;
      }>(`SELECT * FROM local_group_members WHERE left_at_ms IS NULL ORDER BY joined_at_ms ASC`);

  return rows.map((r) => ({
    id: r.id,
    groupId: r.group_id,
    userId: r.user_id,
    displayName: r.display_name,
    role: r.role,
    leftAtMs: r.left_at_ms,
    joinedAtMs: r.joined_at_ms,
  }));
}

export async function addLocalGroupMember(
  groupId: string,
  displayName: string,
  userId: string | null = null
): Promise<LocalGroupMember> {
  const db = await getLocalDb();
  const member: LocalGroupMember = {
    id: createUuidV4(),
    groupId,
    userId,
    displayName: displayName.trim(),
    role: 'member',
    leftAtMs: null,
    joinedAtMs: Date.now(),
  };
  await db.runAsync(
    `INSERT INTO local_group_members (id, group_id, user_id, display_name, role, left_at_ms, joined_at_ms)
     VALUES (?, ?, ?, ?, 'member', NULL, ?)`,
    [member.id, member.groupId, member.userId, member.displayName, member.joinedAtMs]
  );
  return member;
}

export async function removeLocalGroupMember(memberId: string): Promise<void> {
  const db = await getLocalDb();
  await db.runAsync(`UPDATE local_group_members SET left_at_ms = ? WHERE id = ?`, [
    Date.now(),
    memberId,
  ]);
}

export async function createLocalFriend(params: {
  ownerUserId: string;
  displayName: string;
  placeholderEmail?: string | null;
}): Promise<LocalFriend> {
  const db = await getLocalDb();
  const friend: LocalFriend = {
    id: createUuidV4(),
    ownerUserId: params.ownerUserId,
    friendUserId: null,
    displayName: params.displayName.trim(),
    placeholderEmail: params.placeholderEmail?.trim() || null,
    claimedAtMs: null,
    createdAtMs: Date.now(),
  };
  await db.runAsync(
    `INSERT INTO local_friends (id, owner_user_id, friend_user_id, display_name, placeholder_email, claimed_at_ms, created_at_ms)
     VALUES (?, ?, NULL, ?, ?, NULL, ?)`,
    [
      friend.id,
      friend.ownerUserId,
      friend.displayName,
      friend.placeholderEmail,
      friend.createdAtMs,
    ]
  );
  return friend;
}

export async function listLocalFriends(): Promise<LocalFriend[]> {
  const db = await getLocalDb();
  const rows = await db.getAllAsync<{
    id: string;
    owner_user_id: string;
    friend_user_id: string | null;
    display_name: string;
    placeholder_email: string | null;
    claimed_at_ms: number | null;
    created_at_ms: number;
  }>(`SELECT * FROM local_friends ORDER BY created_at_ms DESC`);

  return rows.map((r) => ({
    id: r.id,
    ownerUserId: r.owner_user_id,
    friendUserId: r.friend_user_id,
    displayName: r.display_name,
    placeholderEmail: r.placeholder_email,
    claimedAtMs: r.claimed_at_ms,
    createdAtMs: r.created_at_ms,
  }));
}

export async function claimLocalFriend(friendId: string, claimedEmail: string): Promise<void> {
  const db = await getLocalDb();
  await db.runAsync(
    `UPDATE local_friends SET friend_user_id = ?, placeholder_email = ?, claimed_at_ms = ? WHERE id = ?`,
    [`claimed-${friendId}`, claimedEmail.trim() || null, Date.now(), friendId]
  );
}

export async function getOrCreateDefaultPersonalSpace(
  ownerUserId: string,
  defaultCurrency = 'USD'
): Promise<LocalPersonalSpace> {
  const db = await getLocalDb();
  const existing = await db.getAllAsync<{
    id: string;
    owner_user_id: string;
    name: string;
    currency: string;
    created_at_ms: number;
  }>(`SELECT * FROM local_personal_spaces ORDER BY created_at_ms ASC LIMIT 1`);

  if (existing.length > 0) {
    const r = existing[0];
    return {
      id: r.id,
      ownerUserId: r.owner_user_id,
      name: r.name,
      currency: r.currency,
      createdAtMs: r.created_at_ms,
    };
  }

  const space: LocalPersonalSpace = {
    id: createUuidV4(),
    ownerUserId,
    name: 'Personal Budget',
    currency: defaultCurrency,
    createdAtMs: Date.now(),
  };
  await db.runAsync(
    `INSERT INTO local_personal_spaces (id, owner_user_id, name, currency, created_at_ms) VALUES (?, ?, ?, ?, ?)`,
    [space.id, space.ownerUserId, space.name, space.currency, space.createdAtMs]
  );
  return space;
}

export async function listLocalPersonalSpaces(): Promise<LocalPersonalSpace[]> {
  const db = await getLocalDb();
  const rows = await db.getAllAsync<{
    id: string;
    owner_user_id: string;
    name: string;
    currency: string;
    created_at_ms: number;
  }>(`SELECT * FROM local_personal_spaces ORDER BY created_at_ms ASC`);
  return rows.map((r) => ({
    id: r.id,
    ownerUserId: r.owner_user_id,
    name: r.name,
    currency: r.currency,
    createdAtMs: r.created_at_ms,
  }));
}

export async function createLocalPersonalSpace(
  ownerUserId: string,
  name: string,
  currency: string
): Promise<LocalPersonalSpace> {
  const db = await getLocalDb();
  const space: LocalPersonalSpace = {
    id: createUuidV4(),
    ownerUserId,
    name: name.trim(),
    currency: currency.toUpperCase(),
    createdAtMs: Date.now(),
  };
  await db.runAsync(
    `INSERT INTO local_personal_spaces (id, owner_user_id, name, currency, created_at_ms) VALUES (?, ?, ?, ?, ?)`,
    [space.id, space.ownerUserId, space.name, space.currency, space.createdAtMs]
  );
  return space;
}

export async function appendLocalPersonalEntry(entry: PersonalEntryRecord): Promise<void> {
  const db = await getLocalDb();
  await db.runAsync(
    `INSERT OR IGNORE INTO local_personal_entries (
      id, idempotency_key, space_id, amount_minor, currency, category,
      merchant, month_key, is_reimbursable, reimbursement_status, is_month_closing, created_at_ms
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      entry.id,
      entry.idempotencyKey,
      entry.spaceId,
      entry.amountMinor,
      entry.currency,
      entry.category,
      entry.merchant,
      entry.monthKey,
      entry.isReimbursable ? 1 : 0,
      entry.reimbursementStatus,
      entry.isMonthClosing ? 1 : 0,
      entry.createdAtMs,
    ]
  );
}

export async function listLocalPersonalEntries(spaceId?: string): Promise<PersonalEntryRecord[]> {
  const db = await getLocalDb();
  const rows = spaceId
    ? await db.getAllAsync<{
        id: string;
        idempotency_key: string;
        space_id: string;
        amount_minor: number;
        currency: string;
        category: string;
        merchant: string;
        month_key: string;
        is_reimbursable: number;
        reimbursement_status: PersonalEntryRecord['reimbursementStatus'];
        is_month_closing: number;
        created_at_ms: number;
      }>(`SELECT * FROM local_personal_entries WHERE space_id = ? ORDER BY created_at_ms DESC`, [
        spaceId,
      ])
    : await db.getAllAsync<{
        id: string;
        idempotency_key: string;
        space_id: string;
        amount_minor: number;
        currency: string;
        category: string;
        merchant: string;
        month_key: string;
        is_reimbursable: number;
        reimbursement_status: PersonalEntryRecord['reimbursementStatus'];
        is_month_closing: number;
        created_at_ms: number;
      }>(`SELECT * FROM local_personal_entries ORDER BY created_at_ms DESC`);

  return rows.map((r) => ({
    id: r.id,
    idempotencyKey: r.idempotency_key,
    spaceId: r.space_id,
    amountMinor: r.amount_minor,
    currency: r.currency,
    category: r.category,
    merchant: r.merchant,
    monthKey: r.month_key,
    isReimbursable: r.is_reimbursable === 1,
    reimbursementStatus: r.reimbursement_status,
    isMonthClosing: r.is_month_closing === 1,
    createdAtMs: r.created_at_ms,
  }));
}

export async function updatePersonalReimbursementStatus(
  entryId: string,
  status: PersonalEntryRecord['reimbursementStatus']
): Promise<void> {
  const db = await getLocalDb();
  await db.runAsync(`UPDATE local_personal_entries SET reimbursement_status = ? WHERE id = ?`, [
    status,
    entryId,
  ]);
}

export async function recordLocalConsent(
  userId: string,
  consentType: string,
  granted: boolean
): Promise<LocalConsentRecord> {
  const db = await getLocalDb();
  const record: LocalConsentRecord = {
    id: createUuidV4(),
    userId,
    consentType,
    granted,
    recordedAtMs: Date.now(),
  };
  await db.runAsync(
    `INSERT INTO local_consent_records (id, user_id, consent_type, granted, recorded_at_ms) VALUES (?, ?, ?, ?, ?)`,
    [record.id, record.userId, record.consentType, granted ? 1 : 0, record.recordedAtMs]
  );
  return record;
}

export async function listLocalConsents(): Promise<LocalConsentRecord[]> {
  const db = await getLocalDb();
  const rows = await db.getAllAsync<{
    id: string;
    user_id: string;
    consent_type: string;
    granted: number;
    recorded_at_ms: number;
  }>(`SELECT * FROM local_consent_records ORDER BY recorded_at_ms DESC`);
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    consentType: r.consent_type,
    granted: r.granted === 1,
    recordedAtMs: r.recorded_at_ms,
  }));
}

export async function getLocalAllowlist(): Promise<string[]> {
  const db = await getLocalDb();
  const rows = await db.getAllAsync<{ value_json: string }>(
    `SELECT value_json FROM local_app_settings WHERE key = 'capture_allowlist'`
  );
  if (rows.length === 0) {
    return Array.from(DEFAULT_WALLET_ALLOWLIST);
  }
  return JSON.parse(rows[0].value_json) as string[];
}

export async function setLocalAllowlist(packages: readonly string[]): Promise<void> {
  const db = await getLocalDb();
  await db.runAsync(
    `INSERT INTO local_app_settings (key, value_json) VALUES ('capture_allowlist', ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json`,
    [JSON.stringify(Array.from(new Set(packages)))]
  );
}

export async function getPendingOutbox(): Promise<OutboxMutation[]> {
  const db = await getLocalDb();
  const rows = await db.getAllAsync<{
    id: string;
    idempotency_key: string;
    entity_type: OutboxMutation['entityType'];
    entity_id: string;
    expected_version: number;
    payload_json: string;
    status: OutboxMutation['status'];
    attempts: number;
    last_error: string | null;
    created_at_ms: number;
    updated_at_ms: number;
  }>(`SELECT * FROM sync_outbox WHERE status = 'PENDING' ORDER BY created_at_ms ASC`);

  return rows.map((r) => ({
    id: r.id,
    idempotencyKey: r.idempotency_key,
    entityType: r.entity_type,
    entityId: r.entity_id,
    expectedVersion: r.expected_version,
    payload: JSON.parse(r.payload_json) as unknown,
    status: r.status,
    attempts: r.attempts,
    lastError: r.last_error,
    createdAtMs: r.created_at_ms,
    updatedAtMs: r.updated_at_ms,
  }));
}

export async function listAllOutbox(): Promise<OutboxMutation[]> {
  const db = await getLocalDb();
  const rows = await db.getAllAsync<{
    id: string;
    idempotency_key: string;
    entity_type: OutboxMutation['entityType'];
    entity_id: string;
    expected_version: number;
    payload_json: string;
    status: OutboxMutation['status'];
    attempts: number;
    last_error: string | null;
    created_at_ms: number;
    updated_at_ms: number;
  }>(`SELECT * FROM sync_outbox ORDER BY created_at_ms DESC`);

  return rows.map((r) => ({
    id: r.id,
    idempotencyKey: r.idempotency_key,
    entityType: r.entity_type,
    entityId: r.entity_id,
    expectedVersion: r.expected_version,
    payload: JSON.parse(r.payload_json) as unknown,
    status: r.status,
    attempts: r.attempts,
    lastError: r.last_error,
    createdAtMs: r.created_at_ms,
    updatedAtMs: r.updated_at_ms,
  }));
}

export async function saveOutboxReconciliation(
  item: OutboxMutation,
  result: SyncTransportResult,
  nowMs: number
): Promise<OutboxMutation> {
  const updated = reconcileOutboxItem(item, result, nowMs);
  const db = await getLocalDb();
  await db.runAsync(
    `UPDATE sync_outbox SET status = ?, attempts = ?, last_error = ?, updated_at_ms = ? WHERE id = ?`,
    [updated.status, updated.attempts, updated.lastError ?? null, updated.updatedAtMs, updated.id]
  );
  return updated;
}

export async function exportAllLocalData(): Promise<string> {
  const [groups, members, friends, ledger, spaces, personal, consents, outbox] = await Promise.all([
    listLocalGroups(),
    listLocalGroupMembers(),
    listLocalFriends(),
    listLocalLedgerEntries(),
    listLocalPersonalSpaces(),
    listLocalPersonalEntries(),
    listLocalConsents(),
    listAllOutbox(),
  ]);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      groups,
      members,
      friends,
      ledger,
      personalSpaces: spaces,
      personalEntries: personal,
      consents,
      outbox,
    },
    null,
    2
  );
}

export async function deleteAndAnonymizeLocalData(): Promise<void> {
  const db = await getLocalDb();
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM local_personal_entries;
      DELETE FROM local_personal_spaces;
      DELETE FROM local_consent_records;
      DELETE FROM local_friends;
      UPDATE local_group_members SET display_name = 'Deleted user', user_id = NULL WHERE role = 'owner';
    `);
  });
}
