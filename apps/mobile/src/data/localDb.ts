import * as SQLite from 'expo-sqlite';
import {
  enqueueOutbox,
  reconcileOutboxItem,
  type LedgerEntry,
  type OutboxMutation,
  type SyncTransportResult,
} from '@juvaru/core';
import { getOrCreateDatabaseKey } from './keystore';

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

    CREATE TABLE IF NOT EXISTS local_friends (
      id TEXT PRIMARY KEY NOT NULL,
      owner_user_id TEXT NOT NULL,
      friend_user_id TEXT,
      display_name TEXT NOT NULL,
      placeholder_email TEXT,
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
