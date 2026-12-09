export const DEFAULT_EXCHANGE_RATE_MICROS = 1_000_000;
export const SUPPORTED_CURRENCIES = ['CAD', 'USD', 'EUR', 'GBP'] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

/**
 * Resolves a default 3-letter ISO currency code from a BCP-47 device locale.
 */
export function detectDeviceDefaultCurrency(localeOverride?: string): SupportedCurrency {
  let locale = localeOverride;
  if (!locale) {
    try {
      locale = Intl.DateTimeFormat().resolvedOptions().locale;
    } catch {
      locale = 'en-US';
    }
  }
  const upper = locale.trim().toUpperCase().replaceAll('_', '-');
  if (upper.endsWith('-CA') || upper === 'FR-CA' || upper === 'EN-CA') return 'CAD';
  if (upper.endsWith('-GB') || upper === 'EN-GB') return 'GBP';
  if (
    /-(FR|DE|ES|IT|NL|BE|IE|PT|AT|FI|GR|LU)\b/.test(upper) ||
    upper === 'FR' ||
    upper === 'DE'
  ) {
    return 'EUR';
  }
  return 'USD';
}

export interface Money {
  readonly amountMinor: number;
  readonly currency: string;
}

export function createMoney(amountMinor: number, currency: string): Money {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`amountMinor must be a safe integer, received ${amountMinor}`);
  }
  const normalizedCurrency = currency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(normalizedCurrency)) {
    throw new RangeError(`currency must be a 3-letter ISO code, received "${currency}"`);
  }
  return { amountMinor, currency: normalizedCurrency };
}

export function addMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error(`Currency mismatch: ${a.currency} vs ${b.currency}`);
  }
  return createMoney(a.amountMinor + b.amountMinor, a.currency);
}

export function subtractMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error(`Currency mismatch: ${a.currency} vs ${b.currency}`);
  }
  return createMoney(a.amountMinor - b.amountMinor, a.currency);
}

/**
 * Parses a decimal string like "18.50" or "-4.25" into integer minor units without floats.
 */
export function parseMajorToMinorStrict(raw: string): number | null {
  const cleaned = raw.trim().replaceAll(',', '');
  if (!/^-?\d+(?:\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }
  const negative = cleaned.startsWith('-');
  const unsigned = negative ? cleaned.slice(1) : cleaned;
  const [wholePart, fracPart = ''] = unsigned.split('.');
  const paddedFrac = fracPart.padEnd(2, '0');
  const magnitude = Number(wholePart) * 100 + Number(paddedFrac);
  if (!Number.isSafeInteger(magnitude)) {
    return null;
  }
  return negative ? (magnitude === 0 ? 0 : -magnitude) : magnitude;
}

/**
 * Converts integer minor units using an integer micro-scaled exchange rate
 * (1_000_000 = 1.000000). Uses BigInt half-up rounding symmetrically around zero.
 */
export function convertAmountMinor(amountMinor: number, exchangeRateMicros: number): number {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`amountMinor must be a safe integer, received ${amountMinor}`);
  }
  if (!Number.isSafeInteger(exchangeRateMicros) || exchangeRateMicros <= 0) {
    throw new RangeError(`exchangeRateMicros must be positive safe integer, received ${exchangeRateMicros}`);
  }
  if (amountMinor === 0 || exchangeRateMicros === DEFAULT_EXCHANGE_RATE_MICROS) {
    return amountMinor;
  }
  const sign = amountMinor < 0 ? -1n : 1n;
  const absAmount = BigInt(Math.abs(amountMinor));
  const rate = BigInt(exchangeRateMicros);
  const converted = (absAmount * rate + 500_000n) / 1_000_000n;
  const result = Number(sign * converted);
  if (!Number.isSafeInteger(result)) {
    throw new RangeError('Converted amount exceeds MAX_SAFE_INTEGER');
  }
  return result;
}

export function convertMoney(
  money: Money,
  targetCurrency: string,
  exchangeRateMicros: number
): Money {
  const normalizedTarget = targetCurrency.trim().toUpperCase();
  if (normalizedTarget === money.currency) {
    return createMoney(money.amountMinor, normalizedTarget);
  }
  return createMoney(convertAmountMinor(money.amountMinor, exchangeRateMicros), normalizedTarget);
}
