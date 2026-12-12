import { describe, it, expect } from 'vitest';
import { en } from '@/lib/i18n/en';
import { es } from '@/lib/i18n/es';
import { uiEn, uiEs } from '@/lib/i18n/ui';
import { t } from '@/lib/i18n';
import { analyze, DEFAULT_CONFIG } from '@/lib/engine';
import type { AnalysisResult, MessageRef } from '@/lib/engine/types';
import { bill, line, testSnapshot } from '../engine/fixtures';

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

/** Run fixtures that make every rule fire or abstain, and collect every message key the engine can emit. */
function emitted(): { refs: MessageRef[]; labels: string[]; reasons: string[] } {
  const snap = testSnapshot();
  const cfg = { ...DEFAULT_CONFIG, supply_phrases: ['GLOVES'] };
  const dup = { code: 'J1885', description: 'K', unit: '15 MG', quantity: '1', unit_price_cents: 10000, amount_cents: 10000 };
  const results: AnalysisResult[] = [
    analyze(bill([line({ id: 'L1', quantity: '2', unit_price_cents: 10233, amount_cents: 24066 }), line({ id: 'L2', quantity: '3', unit_price_cents: 1000, amount_cents: 2000 }), line({ id: 'L3', amount_cents: 1000 })],
      { totals: { total_charges_cents: 99999, adjustments_cents: -1, payments_cents: -1, balance_due_cents: 5 } }), snap, cfg),
    analyze(bill([line({ id: 'L1', quantity: '2', unit_price_cents: 10233, amount_cents: 24066 })], { totals: { total_charges_cents: 20466, adjustments_cents: null, payments_cents: null, balance_due_cents: null } }), snap, cfg),
    analyze(bill([line({ id: 'L1', ...dup }), line({ id: 'L2', ...dup }), line({ id: 'L3', code: 'J7120', unit: '1000 ML', quantity: '3' }), line({ id: 'L4', code: 'J7050' }),
      line({ id: 'L5', code: 'G0480' }), line({ id: 'L6', code: 'G0480' }), line({ id: 'L7', code: 'G0479' }), line({ id: 'L8', description: 'GLOVES' }),
      line({ id: 'L9', service_date: '2026-11-09' }), line({ id: 'L10', code: 'G0378', quantity: '4', unit_price_cents: 30000, amount_cents: 120000 }),
      line({ id: 'L11', code: 'J1885', unit: '15 MG', quantity: '9', unit_price_cents: 20000, amount_cents: 180000 }), line({ id: 'L12', code: 'J2405', unit: '4 MG' }),
      line({ id: 'L13', code: 'J2405', charge_code: 'C-200', unit: '4 MG' }), line({ id: 'L14', code: '99283' }), line({ id: 'L15', code: 'J1885', unit: null }),
      line({ id: 'L16', code: 'J1885', unit: '30 MG' }), line({ id: 'L17', service_date: null }), line({ id: 'L18', quantity: null })]), { ...snap, scope: 'public' }, cfg),
    analyze(bill([line({ id: 'L1', code: 'A4216', unit_price_cents: 5000, amount_cents: 5000 }), line({ id: 'L2', code: 'G0378', unit_price_cents: 50000, amount_cents: 50000 }),
      line({ id: 'L3', code: 'G0480', modifiers_visible: false }), line({ id: 'L4', code: 'G0479', modifiers_visible: false }), line({ id: 'L5', ...dup, modifiers_visible: false }), line({ id: 'L6', ...dup, modifiers_visible: false })],
      { payer: 'insured', self_pay_confirmed: false, completeness: 'partial', totals: { total_charges_cents: 1, adjustments_cents: null, payments_cents: null, balance_due_cents: 1 } }), snap, cfg),
    analyze(bill([line({ id: 'L1', code: 'J1885', unit: '15 MG' }), line({ id: 'L2', kind: 'adjustment', quantity: null, unit_price_cents: null, amount_cents: -5 })], { reference_facility_id: null, service_from: null }), snap, cfg),
    analyze(bill([line({ id: 'L1', code: 'J1885', unit: '15 MG', service_date: '2024-01-01' })], { component: 'professional', service_from: '2024-01-01', service_to: '2024-01-01' }), { ...snap, ptp: [] }, cfg),
    analyze(bill([line({ id: 'L1', code: 'J1885', unit: '15 MG', service_date: '2024-01-01' })], { setting: 'inpatient', payer: 'self_pay', self_pay_confirmed: false }), snap, cfg),
  ];
  const refs: MessageRef[] = [];
  const labels: string[] = [];
  const reasons: string[] = [];
  for (const r of results) {
    for (const f of r.findings) {
      refs.push(f.title, f.explanation, f.question, f.receipt.method, f.receipt.equation, ...f.notes);
      for (const b of f.receipt.bill) labels.push(...b.values.map((v) => v.label));
      if (f.receipt.reference) labels.push(...f.receipt.reference.values.map((v) => v.label));
    }
    for (const u of r.unchecked) { reasons.push(`reason.${u.reason}`); labels.push(...u.context.map((c) => c.label)); }
    for (const c of r.checks) if (c.not_applicable_reason) reasons.push(`reason.${c.not_applicable_reason}`);
  }
  return { refs, labels, reasons };
}

describe('i18n catalogs', () => {
  it('English and Spanish engine catalogs have identical keys and placeholders', () => {
    expect(Object.keys(es).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en)) expect(placeholders(es[k]), k).toEqual(placeholders(en[k]));
  });
  it('UI catalogs have identical keys and placeholders', () => {
    expect(Object.keys(uiEs).sort()).toEqual(Object.keys(uiEn).sort());
    for (const k of Object.keys(uiEn)) expect(placeholders(uiEs[k]), k).toEqual(placeholders(uiEn[k]));
  });
  it('every message, label and reason the engine emits exists in both locales and renders without leftovers', () => {
    const { refs, labels, reasons } = emitted();
    const keys = new Set([...refs.map((r) => r.key), ...labels, ...reasons]);
    expect(keys.size).toBeGreaterThan(60);
    for (const k of keys) { expect(en[k], `en missing ${k}`).toBeDefined(); expect(es[k], `es missing ${k}`).toBeDefined(); }
    for (const r of refs) for (const loc of ['en', 'es'] as const) {
      const s = t(loc, r.key, r.params);
      expect(s, `${loc} ${r.key}`).not.toMatch(/\{\w+\}/);
    }
  });
  it('formats money, dates and Medicare mills per locale', () => {
    expect(t('en', 'r4.line.equation', { qty: '2', unit_price: 10282, computed: 20564, printed: 30846, diff: 10282 })).toBe('2 × $102.82 = $205.64; the bill prints $308.46, a difference of $102.82');
    expect(t('es', 'r8.equation', { date: '2026-11-14', from: '2026-11-13', to: '2026-11-13' })).toContain('14 nov 2026');
    expect(t('en', 'r9.equation', { unit_price: 10000, medicare_mills: 569, ratio: 175.75 })).toContain('$0.569');
  });
});
