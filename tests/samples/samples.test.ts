import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { analyze } from '@/lib/engine';
import { ReferenceSnapshot } from '@/lib/schema/reference';
import { SAMPLE_IDS, sampleDraft } from '@/lib/samples';
import { suggestUnits } from '@/lib/confirm/suggest';
import { applyConfirmations, editLine } from '@/lib/confirm/apply';
import type { AnalysisResult } from '@/lib/engine/types';

const snap = ReferenceSnapshot.parse(JSON.parse(readFileSync('data/seed/reference-snapshot.json', 'utf8')));
type F = { rule: string; variant?: string; lines: string[]; amount_cents: number | null; counts_toward_headline?: boolean };
const expectedOf = (id: string) => JSON.parse(readFileSync(`data/samples/${id}/expected.json`, 'utf8'));
const k = (f: { rule: string; variant?: string | null; line_ids?: string[]; lines?: string[] }) => `${f.rule}|${f.rule === 'R4' ? f.variant : ''}|${[...(f.line_ids ?? f.lines ?? [])].sort().join(',')}`;

function compareFindings(r: AnalysisResult, want: F[]) {
  expect(r.findings.map(k).sort()).toEqual(want.map(k).sort());
  for (const w of want) {
    const got = r.findings.find((f) => k(f) === k(w))!;
    expect(got.amount_cents, k(w)).toBe(w.amount_cents);
    if (w.counts_toward_headline !== undefined) expect(got.counts_toward_headline, k(w)).toBe(w.counts_toward_headline);
  }
}

describe.each(SAMPLE_IDS)('sample %s (hand-declared expected.json)', (id) => {
  const exp = expectedOf(id);
  const draft = sampleDraft(id);
  it('cached extraction is a valid draft with context unknown until confirmed', () => {
    expect(draft.payer).toBe('unknown');
    expect(draft.lines.every((l) => l.provenance.source === 'sample_cache')).toBe(true);
  });
  it('Confirm screen suggests exactly the declared units, each with its source text', () => {
    const s = suggestUnits(draft);
    expect(Object.fromEntries(Object.entries(s).map(([l, v]) => [l, v.unit]))).toEqual(exp.suggested_units);
  });
  const bill = applyConfirmations(draft, exp.confirm);
  const r = analyze(bill, snap);
  it('findings, amounts and headline match', () => {
    compareFindings(r, exp.findings);
    expect(r.headline.amount_cents).toBe(exp.headline_cents);
  });
  it('declared abstentions are reported with their reasons', () => {
    for (const a of exp.abstain) {
      expect(r.unchecked.some((u) => u.rule === a.rule && u.reason === a.reason && a.lines.every((l: string) => u.line_ids.includes(l))), `${a.rule} ${a.reason} ${a.lines}`).toBe(true);
    }
  });
  if (exp.demo_edit) it('signature moment: one quantity edit updates findings and headline together', () => {
    const d = exp.demo_edit;
    const after = analyze(editLine(bill, d.line, d.field, d.to), snap);
    compareFindings(after, d.after.findings);
    expect(after.headline.amount_cents).toBe(d.after.headline_cents);
    expect(analyze(editLine(bill, d.line, d.field, d.from), snap).headline.amount_cents).toBe(exp.headline_cents);
  });
});
