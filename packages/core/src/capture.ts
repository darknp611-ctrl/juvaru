export type CaptureStatus =
  | 'DETECTED'
  | 'PENDING'
  | 'POSTED'
  | 'REVERSED'
  | 'REFUNDED';

export type UserDecision = 'UNREVIEWED' | 'SHARED' | 'PERSONAL' | 'IGNORED';

export interface NotificationInput {
  readonly packageName: string;
  readonly title: string;
  readonly text: string;
  readonly timestampMs: number;
}

export interface ParsedCapture {
  readonly sourcePackage: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly merchant: string;
  readonly cardLast4: string | null;
  readonly status: CaptureStatus;
  readonly confidence: number;
  readonly fingerprint: string;
  readonly timestampMs: number;
}

export type ParseResult =
  | {
      readonly shouldCapture: true;
      readonly capture: ParsedCapture;
    }
  | {
      readonly shouldCapture: false;
      readonly reason: 'not-allowlisted' | 'promo' | 'otp' | 'declined' | 'non-payment';
    };

export interface CaptureRecord {
  readonly id: string;
  readonly fingerprint: string;
  readonly sourcePackage: string;
  readonly amountMinor: number;
  readonly currency: string;
  readonly merchant: string;
  readonly cardLast4: string | null;
  readonly status: CaptureStatus;
  readonly decision: UserDecision;
  readonly linkedCaptureId: string | null;
  readonly confidence: number;
  readonly createdAtMs: number;
  readonly updatedAtMs: number;
}

export const DEFAULT_WALLET_ALLOWLIST = new Set<string>([
  'com.google.android.apps.walletnfcrel',
  'com.samsung.android.spay',
  'com.paypal.android.p2pmobile',
  'com.chase.sig.android',
  'net.bnpparibas.mescomptes',
  'com.rbc.mobile.android',
]);

export const DEDUP_WINDOW_MS = 15 * 60 * 1000;

const NEGATIVE_RULES: ReadonlyArray<{
  readonly reason: 'otp' | 'declined' | 'promo' | 'non-payment';
  readonly pattern: RegExp;
}> = [
  {
    reason: 'otp',
    pattern:
      /(?:verification code|one-time|\botp\b|passcode|security code|code de sécurité|3d secure|do not share)/i,
  },
  {
    reason: 'declined',
    pattern:
      /(?:\bdeclined\b|\bfailed\b|insufficient funds|paiement refusé|\brefusé|\brejected\b|\bunsuccessful\b)/i,
  },
  {
    reason: 'promo',
    pattern:
      /(?:\boffer\b|\bcashback\b|\bbonus\b|loyalty card|\breward\b|\bpromo\b|offre spéciale|\bgagnez\b|\bparrainant\b|save your)/i,
  },
  {
    reason: 'non-payment',
    pattern: /(?:monthly statement|statement.*available|relevé mensuel)/i,
  },
];

const PAYMENT_CUE_PATTERN =
  /(?:\bpaid\b|\bspent\b|\bpurchase\b|\bpending\b|\bauthorized\b|\btransaction\b|\breversed\b|\brefund\b|\bremboursement\b|\bpaiement\b|\bachat\b|payé|reçu)/i;

const AMOUNT_PATTERNS: ReadonlyArray<{
  readonly regex: RegExp;
  readonly defaultCurrency?: string;
}> = [
  // e.g. CA$28.40, US$14.50, $14.50, £6.80, €18.50
  {
    regex: /(CA\$|CAD|US\$|USD|\$|£|GBP|€|EUR)\s*([0-9]+(?:[.,][0-9]{2}))/i,
  },
  // e.g. 18,50 € or 42,90 $ CAD or 12,00 EUR
  {
    regex: /([0-9]+(?:[.,][0-9]{2}))\s*(€|EUR|£|GBP|\$\s*CAD|CAD|\$|USD)/i,
  },
];

function resolveCurrency(symbolOrCode: string, fullText: string): string {
  const token = symbolOrCode.trim().toUpperCase();
  if (token === 'CA$' || token === 'CAD' || token === '$ CAD') return 'CAD';
  if (token === 'US$' || token === 'USD') return 'USD';
  if (token === '€' || token === 'EUR') return 'EUR';
  if (token === '£' || token === 'GBP') return 'GBP';
  if (token === '$') {
    if (/\bCAD\b/i.test(fullText)) return 'CAD';
    return 'USD';
  }
  return 'USD';
}

function parseAmountMinor(rawAmount: string): number {
  const normalized = rawAmount.replace(',', '.');
  const [wholePart, fracPart = '00'] = normalized.split('.');
  return Number.parseInt(wholePart, 10) * 100 + Number.parseInt(fracPart.padEnd(2, '0').slice(0, 2), 10);
}

function detectStatus(text: string): CaptureStatus {
  if (/\b(refund|refunded|remboursement)\b/i.test(text)) return 'REFUNDED';
  if (/\b(reversed|reversal|annul[ée])\b/i.test(text)) return 'REVERSED';
  if (/\b(pending|authorized|autorisation|en attente)\b/i.test(text)) return 'PENDING';
  return 'POSTED';
}

function extractCardLast4(text: string): string | null {
  const match = text.match(/(?:•{2,4}|\*|ending in|card|carte)\s*(\d{4})\b/i);
  return match ? match[1] : null;
}

function cleanMerchant(raw: string): string {
  return raw
    .replace(/\b(?:with|using|on|par|avec)\s+(?:visa|mastercard|amex|card|carte).*$/i, '')
    .replace(/\((?:card|carte).*?\)/i, '')
    .replace(/(?:•{2,4}|\*)\s*\d{4}.*$/i, '')
    .replace(/\bending in\s+\d{4}.*$/i, '')
    .trim();
}

function extractMerchant(text: string): string {
  const patterns = [
    /\b(?:at|chez|reçu de|from|to)\s+([A-Za-zÀ-ÖØ-öø-ÿ][A-Za-z0-9À-ÖØ-öø-ÿ'&.\- ]{1,45})/i,
    /\bwith\s+(?!visa\b|mastercard\b|amex\b|card\b|carte\b)([A-Za-zÀ-ÖØ-öø-ÿ][A-Za-z0-9À-ÖØ-öø-ÿ'&.\- ]{1,45})/i,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) {
      const cleaned = cleanMerchant(m[1]);
      if (cleaned.length > 0) return cleaned;
    }
  }
  return 'Unknown Merchant';
}

export function normalizeMerchant(merchant: string): string {
  return merchant.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function computeFingerprint(params: {
  cardLast4: string | null;
  amountMinor: number;
  currency: string;
  merchant: string;
  timestampMs: number;
  windowMs?: number;
}): string {
  const bucket = Math.floor(params.timestampMs / (params.windowMs ?? DEDUP_WINDOW_MS));
  return [
    params.cardLast4 ?? 'nocard',
    String(params.amountMinor),
    params.currency.toUpperCase(),
    normalizeMerchant(params.merchant),
    String(bucket),
  ].join('|');
}

export function parseNotification(
  input: NotificationInput,
  allowlist: ReadonlySet<string> = DEFAULT_WALLET_ALLOWLIST
): ParseResult {
  if (!allowlist.has(input.packageName)) {
    return { shouldCapture: false, reason: 'not-allowlisted' };
  }

  const combined = `${input.title} ${input.text}`.trim();
  for (const rule of NEGATIVE_RULES) {
    if (rule.pattern.test(combined)) {
      return { shouldCapture: false, reason: rule.reason };
    }
  }

  if (!PAYMENT_CUE_PATTERN.test(input.text)) {
    return { shouldCapture: false, reason: 'non-payment' };
  }

  let amountMinor: number | null = null;
  let currency = 'USD';

  for (const { regex } of AMOUNT_PATTERNS) {
    const m = input.text.match(regex);
    if (m) {
      const firstIsAmount = /^[0-9]/.test(m[1]);
      const rawAmount = firstIsAmount ? m[1] : m[2];
      const rawCurrency = firstIsAmount ? m[2] : m[1];
      amountMinor = parseAmountMinor(rawAmount);
      currency = resolveCurrency(rawCurrency, input.text);
      break;
    }
  }

  if (amountMinor === null || amountMinor <= 0) {
    return { shouldCapture: false, reason: 'non-payment' };
  }

  const merchant = extractMerchant(input.text);
  const cardLast4 = extractCardLast4(input.text);
  const status = detectStatus(input.text);
  const confidence =
    (merchant !== 'Unknown Merchant' ? 0.5 : 0.25) +
    (cardLast4 !== null ? 0.25 : 0.15) +
    0.25;

  const fingerprint = computeFingerprint({
    cardLast4,
    amountMinor,
    currency,
    merchant,
    timestampMs: input.timestampMs,
  });

  return {
    shouldCapture: true,
    capture: {
      sourcePackage: input.packageName,
      amountMinor,
      currency,
      merchant,
      cardLast4,
      status,
      confidence: Math.min(1, Number(confidence.toFixed(2))),
      fingerprint,
      timestampMs: input.timestampMs,
    },
  };
}

export function ingestCapture(
  records: readonly CaptureRecord[],
  parsed: ParsedCapture,
  nextId: string
): CaptureRecord[] {
  if (parsed.status === 'REFUNDED' || parsed.status === 'REVERSED') {
    const target = [...records]
      .reverse()
      .find(
        (r) =>
          (r.status === 'POSTED' || r.status === 'PENDING') &&
          r.amountMinor === parsed.amountMinor &&
          r.currency === parsed.currency &&
          normalizeMerchant(r.merchant) === normalizeMerchant(parsed.merchant)
      );

    const newRecord: CaptureRecord = {
      id: nextId,
      fingerprint: parsed.fingerprint,
      sourcePackage: parsed.sourcePackage,
      amountMinor: parsed.amountMinor,
      currency: parsed.currency,
      merchant: parsed.merchant,
      cardLast4: parsed.cardLast4,
      status: parsed.status,
      decision: 'UNREVIEWED',
      linkedCaptureId: target ? target.id : null,
      confidence: parsed.confidence,
      createdAtMs: parsed.timestampMs,
      updatedAtMs: parsed.timestampMs,
    };
    return [...records, newRecord];
  }

  const existingIndex = records.findIndex(
    (r) =>
      r.fingerprint === parsed.fingerprint &&
      r.status !== 'REFUNDED' &&
      r.status !== 'REVERSED'
  );

  if (existingIndex >= 0) {
    const existing = records[existingIndex];
    const shouldUpgrade =
      (existing.status === 'PENDING' && parsed.status === 'POSTED') ||
      existing.status === parsed.status;
    if (shouldUpgrade) {
      const updated: CaptureRecord = {
        ...existing,
        status: parsed.status,
        confidence: Math.max(existing.confidence, parsed.confidence),
        updatedAtMs: parsed.timestampMs,
      };
      return records.map((r, idx) => (idx === existingIndex ? updated : r));
    }
  }

  const created: CaptureRecord = {
    id: nextId,
    fingerprint: parsed.fingerprint,
    sourcePackage: parsed.sourcePackage,
    amountMinor: parsed.amountMinor,
    currency: parsed.currency,
    merchant: parsed.merchant,
    cardLast4: parsed.cardLast4,
    status: parsed.status,
    decision: 'UNREVIEWED',
    linkedCaptureId: null,
    confidence: parsed.confidence,
    createdAtMs: parsed.timestampMs,
    updatedAtMs: parsed.timestampMs,
  };
  return [...records, created];
}

export function applyUserDecision(
  records: readonly CaptureRecord[],
  captureId: string,
  decision: UserDecision,
  nowMs: number
): CaptureRecord[] {
  return records.map((r) =>
    r.id === captureId ? { ...r, decision, updatedAtMs: nowMs } : r
  );
}
