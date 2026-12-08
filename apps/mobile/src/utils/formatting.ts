import { resolveEffectiveExpenses, type LedgerEntry } from '@juvaru/core';

/**
 * Parses a decimal major-unit string (e.g. "24.50" or "24,5") into integer minor units
 * using pure string digit arithmetic (no floating-point math).
 * Returns null if the input is empty or invalid.
 */
export function parseMajorToMinor(raw: string): number | null {
  const cleaned = raw.trim().replace(',', '.');
  if (!cleaned) return null;
  const match = cleaned.match(/^(\d+)(?:\.(\d{0,2}))?$/);
  if (!match) return null;
  const whole = Number.parseInt(match[1], 10);
  const fracPadded = (match[2] ?? '').padEnd(2, '0');
  const frac = Number.parseInt(fracPadded, 10);
  const total = whole * 100 + frac;
  if (!Number.isSafeInteger(total) || total < 0) return null;
  return total;
}

/**
 * Formats integer minor units as a major-unit string without floats.
 */
export function formatMinorPlain(amountMinor: number): string {
  const sign = amountMinor < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(amountMinor));
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return `${sign}${whole}.${frac}`;
}

export function currentMonthKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function monthKeyFromMs(tsMs: number): string {
  return currentMonthKey(tsMs);
}

/**
 * Computes the user's share of non-deleted shared expenses for a given month and currency.
 */
export function computeUserSharedShareForMonth(
  entries: readonly LedgerEntry[],
  userId: string,
  monthKey: string,
  currency: string
): number {
  const targetCurrency = currency.toUpperCase();
  let sum = 0;
  for (const resolved of resolveEffectiveExpenses(entries)) {
    if (resolved.isDeleted) continue;
    const e = resolved.effectiveEntry;
    if (e.currency.toUpperCase() !== targetCurrency) continue;
    if (monthKeyFromMs(e.createdAtMs) !== monthKey) continue;
    const share = e.splits.find((s) => s.participantId === userId);
    if (share) {
      sum += share.shareMinor;
    }
  }
  return sum;
}

export function createUuidV4(): string {
  // Deterministic RFC 4122 v4 format compatible with Postgres UUID columns
  const hex = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 36; i += 1) {
    if (i === 8 || i === 13 || i === 18 || i === 23) {
      out += '-';
    } else if (i === 14) {
      out += '4';
    } else if (i === 19) {
      const r = Math.floor(Math.random() * 4) + 8;
      out += hex[r];
    } else {
      out += hex[Math.floor(Math.random() * 16)];
    }
  }
  return out;
}
