/**
 * Locale-aware rendering of engine messages and UI strings. Params are formatted by NAME, so the engine
 * stays display-free: money params are integer cents, *_mills are 1/1000 USD, dates are ISO YYYY-MM-DD.
 */
import { en } from './en';
import { es } from './es';
import { uiEn, uiEs } from './ui';
import type { MessageRef, Param, ReceiptValue } from '../engine/types';

export type Locale = 'en' | 'es';
export const LOCALES: Locale[] = ['en', 'es'];
const catalogs: Record<Locale, Record<string, string>> = { en: { ...en, ...uiEn }, es: { ...es, ...uiEs } };

const MONEY = new Set(['unit_price', 'computed', 'printed', 'diff', 'reference', 'per_unit', 'sum', 'total', 'adj', 'pay', 'expected', 'amount', 'headline', 'cents']);
const MILLS = new Set(['medicare_mills', 'mills']);
const DATES = new Set(['date', 'from', 'to', 'file_date', 'effective']);

const tag = (l: Locale) => (l === 'es' ? 'es-US' : 'en-US');

export function formatMoney(cents: number, locale: Locale): string {
  return new Intl.NumberFormat(tag(locale), { style: 'currency', currency: 'USD' }).format(cents / 100);
}
export function formatMills(mills: number, locale: Locale): string {
  const digits = mills % 10 === 0 ? 2 : 3;
  return new Intl.NumberFormat(tag(locale), { style: 'currency', currency: 'USD', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(mills / 1000);
}
export function formatDate(iso: string, locale: Locale): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(tag(locale), { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
}
export function formatQty(q: string | number, locale: Locale): string {
  const n = typeof q === 'number' ? q : Number(q);
  if (!Number.isFinite(n)) return String(q);
  return new Intl.NumberFormat(tag(locale), { maximumFractionDigits: 4 }).format(n);
}

export function formatParam(name: string, v: Param, locale: Locale): string {
  if (v === null || v === undefined) return locale === 'es' ? 'desconocido' : 'unknown';
  if (typeof v === 'number' && MONEY.has(name)) return formatMoney(v, locale);
  if (typeof v === 'number' && MILLS.has(name)) return formatMills(v, locale);
  if (typeof v === 'string' && DATES.has(name)) return formatDate(v, locale);
  if (name === 'ratio' && typeof v === 'number') return formatQty(v, locale);
  if ((name === 'qty' || name === 'units') && (typeof v === 'number' || /^-?\d+(\.\d+)?$/.test(String(v)))) return formatQty(v as string, locale);
  if (typeof v === 'boolean') return v ? (locale === 'es' ? 'sí' : 'yes') : 'no';
  return String(v);
}

/** Translate a key with params. Missing keys render the key itself (and are caught by tests). */
export function t(locale: Locale, key: string, params: Record<string, Param> = {}): string {
  const k = params.count === 1 && `${key}.one` in catalogs[locale] ? `${key}.one` : key;
  const tpl = catalogs[locale][k] ?? catalogs.en[k] ?? key;
  return tpl.replace(/\{(\w+)\}/g, (_, n: string) => (n in params ? formatParam(n, params[n], locale) : `{${n}}`));
}

export const tm = (locale: Locale, m: MessageRef) => t(locale, m.key, m.params);

export function formatValue(v: ReceiptValue, locale: Locale): string {
  if (v.value === null) return '—';
  switch (v.kind) {
    case 'money': return formatMoney(v.value as number, locale);
    case 'mills': return formatMills(v.value as number, locale);
    case 'date': return formatDate(String(v.value), locale);
    case 'qty': return formatQty(v.value as string, locale);
    default: return String(v.value);
  }
}

export function hasKey(locale: Locale, key: string): boolean {
  return key in catalogs[locale];
}
export function catalog(locale: Locale): Record<string, string> {
  return catalogs[locale];
}
