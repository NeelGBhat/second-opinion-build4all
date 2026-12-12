import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { analyze } from '@/lib/engine';
import { ReferenceSnapshot } from '@/lib/schema/reference';
import { sampleDraft } from '@/lib/samples';
import { applyConfirmations, editLine } from '@/lib/confirm/apply';
import { buildLetter, buildScript, letterBasis } from '@/lib/letter';

const snap = ReferenceSnapshot.parse(JSON.parse(readFileSync('data/seed/reference-snapshot.json', 'utf8')));
const exp = JSON.parse(readFileSync('data/samples/A/expected.json', 'utf8'));
const bill = applyConfirmations(sampleDraft('A'), exp.confirm);

describe('inquiry letter (sample A)', () => {
  const r = analyze(bill, snap);
  const en = buildLetter(bill, r, 'en');
  it('names the disputed line, the formula, a dated source and the headline; placeholders only for patient details', () => {
    expect(en).toContain('line 3 (Nov 14, 2026, code J0780, PROCHLORPERAZINE INJ UP TO 10 MG, $308.46)');
    expect(en).toContain('2 × $102.82 = $205.64; the bill prints $308.46, a difference of $102.82');
    expect(en).toMatch(/Reference: .*Washington.*dated Nov 23, 2026/);
    expect(en).toContain('the amount I am asking about is $102.82');
    expect(en).toContain('[Account number]');
    expect(en).not.toMatch(/overcharg|fraud|entitled|you owe me/i);
  });
  it('keeps benchmark-only context (R7/R9) out and puts arithmetic first', () => {
    expect(en.indexOf('$308.46')).toBeLessThan(en.indexOf('cash price'));
  });
  it('is fully Spanish in Spanish', () => {
    const es = buildLetter(bill, r, 'es');
    expect(es).toContain('el monto por el que pregunto es $102.82');
    expect(es).toContain('[Número de cuenta]');
    expect(es).not.toMatch(/\b(Please|amount|line \d)\b/);
  });
  it('updates with one quantity edit (signature moment) and its basis changes', () => {
    const r2 = analyze(editLine(bill, 'L3', 'quantity', '3'), snap);
    const after = buildLetter(editLine(bill, 'L3', 'quantity', '3'), r2, 'en');
    expect(after).not.toContain('the amount I am asking about');
    expect(letterBasis(r2, 'en')).not.toBe(letterBasis(r, 'en'));
    expect(buildScript(bill, r, 'en')).toMatch(/^Hello, I’m calling about account \[Account number\], for care on Nov 14, 2026\./);
  });
});
