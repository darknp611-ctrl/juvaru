import { describe, expect, it } from 'vitest';
import {
  evaluateCaptureHealth,
  ingestIosShortcutPayment,
  parseTotalOnlyReceiptText,
} from '../iosCapture';

describe('Phase 3 iOS capture & total-only receipt scan', () => {
  it('extracts total-only fields from English and French receipts without storing raw text', () => {
    const enReceipt = [
      'SWEETGREEN #104',
      '123 Main St',
      'Harvest Bowl      $14.50',
      'Subtotal          $14.50',
      'Tax               $1.31',
      'TOTAL             $15.81',
      'Visa ending in 4242',
    ].join('\n');

    const resEn = parseTotalOnlyReceiptText(enReceipt, { timestampMs: 1_700_000_000_000 });
    expect(resEn.ok).toBe(true);
    if (resEn.ok) {
      expect(resEn.capture.amountMinor).toBe(1581);
      expect(resEn.capture.currency).toBe('USD');
      expect(resEn.capture.merchant).toBe('SWEETGREEN #104');
      expect(resEn.capture.cardLast4).toBe('4242');
      expect(JSON.stringify(resEn.capture)).not.toContain('Harvest Bowl');
    }

    const frReceipt = [
      'Boulangerie St-Viateur',
      'Sous-total  10,00 $ CAD',
      'TPS         0,50 $ CAD',
      'Montant total 11,50 $ CAD',
    ].join('\n');

    const resFr = parseTotalOnlyReceiptText(frReceipt, { timestampMs: 1_700_000_000_000 });
    expect(resFr.ok).toBe(true);
    if (resFr.ok) {
      expect(resFr.capture.amountMinor).toBe(1150);
      expect(resFr.capture.currency).toBe('CAD');
      expect(resFr.capture.merchant).toBe('Boulangerie St-Viateur');
    }
  });

  it('rejects empty or non-monetary receipt text', () => {
    expect(parseTotalOnlyReceiptText('   ')).toEqual({ ok: false, reason: 'empty_text' });
    expect(parseTotalOnlyReceiptText('Thank you for visiting!')).toEqual({
      ok: false,
      reason: 'no_total_found',
    });
  });

  it('ingests iOS Shortcut payments as UNREVIEWED and deduplicates within the 15-min window', () => {
    const t0 = 1_700_000_000_000;
    const first = ingestIosShortcutPayment(
      [],
      {
        amountMinor: 2450,
        currency: 'USD',
        merchant: 'Blue Bottle Coffee',
        cardLast4: '4242',
        source: 'ios_shortcuts_wallet',
        timestampMs: t0,
      },
      'cap-ios-1'
    );
    expect(first.records).toHaveLength(1);
    expect(first.latest.decision).toBe('UNREVIEWED');
    expect(first.latest.amountMinor).toBe(2450);

    const dup = ingestIosShortcutPayment(
      first.records,
      {
        amountMinor: 2450,
        currency: 'USD',
        merchant: 'Blue Bottle Coffee',
        cardLast4: '4242',
        source: 'ios_shortcuts_wallet',
        timestampMs: t0 + 60_000,
      },
      'cap-ios-2'
    );
    expect(dup.records).toHaveLength(1);
  });

  it('evaluates honest Capture Health for iOS and Android', () => {
    const iosHealth = evaluateCaptureHealth({
      platform: 'ios',
      hasNotificationAccess: false,
      allowlistCount: 0,
      signedConfigVersion: 1,
      shortcutsConfigured: true,
      captures: [],
    });
    expect(iosHealth.status).toBe('best_effort');
    expect(iosHealth.honestNote).toContain('Best-effort capture');

    const androidNeedsSetup = evaluateCaptureHealth({
      platform: 'android',
      hasNotificationAccess: false,
      allowlistCount: 6,
      signedConfigVersion: 1,
      captures: [],
    });
    expect(androidNeedsSetup.status).toBe('needs_setup');
  });
});
