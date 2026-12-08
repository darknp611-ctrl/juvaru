import { describe, expect, it } from 'vitest';
import {
  enqueueOutbox,
  processRemoteMutation,
  reconcileOutboxItem,
  type OutboxMutation,
} from '../sync';

describe('offline sync outbox & two-device conflict handling', () => {
  const sampleItem = (idempotencyKey: string, expectedVersion = 0): OutboxMutation<{ amountMinor: number }> => ({
    id: `mut-${idempotencyKey}`,
    idempotencyKey,
    entityType: 'ledger_entry',
    entityId: 'exp-100',
    expectedVersion,
    payload: { amountMinor: 1500 },
    status: 'PENDING',
    attempts: 0,
    lastError: null,
    createdAtMs: 1000,
    updatedAtMs: 1000,
  });

  it('prevents duplicate queue entries and handles idempotent retries across reconnects', () => {
    let queue: OutboxMutation<{ amountMinor: number }>[] = [];
    const item = sampleItem('idem-abc', 0);
    queue = enqueueOutbox(queue, item);
    queue = enqueueOutbox(queue, item);
    expect(queue).toHaveLength(1);

    // Offline transient failure increments attempts and stays PENDING
    const retried = reconcileOutboxItem(
      queue[0],
      { status: 'TRANSIENT_ERROR', errorMessage: 'Offline' },
      2000
    );
    expect(retried.status).toBe('PENDING');
    expect(retried.attempts).toBe(1);

    // First delivery succeeds on server
    const firstDelivery = processRemoteMutation(retried, undefined);
    expect(firstDelivery.result.status).toBe('APPLIED');
    expect(firstDelivery.nextState.version).toBe(1);

    // Second retry of same idempotencyKey from another device or dropped ACK is deduplicated
    const duplicateDelivery = processRemoteMutation(retried, firstDelivery.nextState);
    expect(duplicateDelivery.result.status).toBe('DUPLICATE_IDEMPOTENCY');
    expect(duplicateDelivery.nextState.version).toBe(1);

    const synced = reconcileOutboxItem(retried, duplicateDelivery.result, 3000);
    expect(synced.status).toBe('SYNCED');
  });

  it('flags optimistic version conflict when two devices edit different versions', () => {
    const devA = sampleItem('idem-a', 0);
    const devB = sampleItem('idem-b', 0);

    const stateAfterA = processRemoteMutation(devA, undefined);
    expect(stateAfterA.result.status).toBe('APPLIED');

    const conflictB = processRemoteMutation(devB, stateAfterA.nextState);
    expect(conflictB.result.status).toBe('CONFLICT');

    const reconciledB = reconcileOutboxItem(devB, conflictB.result, 4000);
    expect(reconciledB.status).toBe('CONFLICT');
    expect(reconciledB.lastError).toContain('Expected v0, server at v1');
  });
});
