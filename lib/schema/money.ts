/**
 * Locale-independent money and quantity arithmetic. Money is always integer cents.
 * Quantities are decimal strings; products are rounded half-up (away from zero) to whole cents.
 */

const MONEY_RE = /^(-)?\$?\s*(\d{1,3}(?:,\d{3})+|\d+)?(?:\.(\d+))?$/;

/**
 * Parse a printed US-format amount into integer cents.
 * Accepts "1,234.56", "$12", "-3.50", "(3.50)", "3.50 CR", "3.50-". Returns null for empty/unparseable.
 * Distinguishes zero (0) from empty (null). Extra decimals are rounded half-up.
 */
export function parseMoneyToCents(input: string | null | undefined): number | null {
  if (input == null) return null;
  let s = String(input).trim().replace(/−/g, '-');
  if (s === '') return null;
  let negative = false;
  if (/^\(.*\)$/.test(s)) { negative = true; s = s.slice(1, -1).trim(); }
  if (/\s*CR$/i.test(s)) { negative = true; s = s.replace(/\s*CR$/i, '').trim(); }
  if (/-$/.test(s)) { negative = true; s = s.slice(0, -1).trim(); }
  if (s.startsWith('$-')) s = '-' + s.slice(2);
  const m = MONEY_RE.exec(s);
  if (!m || (m[2] === undefined && m[3] === undefined)) return null;
  if (m[1]) negative = !negative;
  const whole = BigInt((m[2] ?? '0').replace(/,/g, ''));
  const frac = m[3] ?? '';
  let cents = whole * 100n + BigInt((frac + '00').slice(0, 2));
  if (frac.length > 2 && Number(frac[2]) >= 5) cents += 1n; // half-up on the third decimal
  const n = Number(cents);
  if (!Number.isSafeInteger(n)) return null;
  return negative && n !== 0 ? -n : n;
}

const QTY_RE = /^(-)?(\d+)(?:\.(\d+))?$/;

/** Validate and canonicalise a decimal quantity string ("2", "2.50", "0.5"). Returns null if invalid. */
export function parseQuantity(input: string | null | undefined): string | null {
  if (input == null) return null;
  const s = String(input).trim().replace(/,/g, '');
  const m = QTY_RE.exec(s);
  if (!m) return null;
  const frac = (m[3] ?? '').replace(/0+$/, '');
  const whole = m[2].replace(/^0+(?=\d)/, '');
  return `${m[1] && (whole !== '0' || frac) ? '-' : ''}${whole}${frac ? '.' + frac : ''}`;
}

/** units × unit price (cents) → cents, rounded half-up away from zero. Exact (BigInt) arithmetic. */
export function multiplyQuantityCents(quantity: string, unitCents: number): number {
  const q = parseQuantity(quantity);
  if (q === null) throw new Error(`invalid quantity: ${quantity}`);
  const neg = q.startsWith('-');
  const [w, f = ''] = q.replace('-', '').split('.');
  const scale = 10n ** BigInt(f.length);
  const qScaled = BigInt(w + f); // quantity × scale
  const prod = qScaled * BigInt(Math.abs(unitCents)); // cents × scale
  let cents = prod / scale;
  if ((prod % scale) * 2n >= scale) cents += 1n;
  const sign = (neg ? -1 : 1) * (unitCents < 0 ? -1 : 1);
  return sign * Number(cents);
}

/** Format cents for display in a given locale (en-US / es-US), always USD. */
export function formatCents(cents: number, locale: 'en' | 'es' = 'en'): string {
  return new Intl.NumberFormat(locale === 'es' ? 'es-US' : 'en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

/** Ratio a/b rounded to 2 decimals, or null when b <= 0. */
export function ratio(a: number, b: number): number | null {
  if (b <= 0) return null;
  return Math.round((a / b) * 100) / 100;
}
