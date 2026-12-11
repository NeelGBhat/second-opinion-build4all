import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { POST } from '@/app/api/analyze/route';
import { analyze } from '@/lib/engine';
import { ReferenceSnapshot } from '@/lib/schema/reference';
import { SAMPLE_IDS, sampleDraft } from '@/lib/samples';
import { applyConfirmations, editLine } from '@/lib/confirm/apply';

const snap = ReferenceSnapshot.parse(JSON.parse(readFileSync('data/seed/reference-snapshot.json', 'utf8')));
const ctxOf = (id: string) => { const { line_units: _u, line_kinds: _k, ...c } = JSON.parse(readFileSync(`data/samples/${id}/expected.json`, 'utf8')).confirm; void _u; void _k; return c; };
const unitsOf = (id: string): Record<string, string> => JSON.parse(readFileSync(`data/samples/${id}/expected.json`, 'utf8')).confirm.line_units;
const post = (body: unknown, type = 'application/json') => POST(new Request('http://x/api/analyze', { method: 'POST', headers: { 'content-type': type }, body: typeof body === 'string' ? body : JSON.stringify(body) }));

describe('/api/analyze (synthetic samples only)', () => {
  it.each(SAMPLE_IDS)('sample %s: server result is identical to the in-browser engine (parity)', async (id) => {
    const edits = Object.entries(unitsOf(id)).map(([line, value]) => ({ line, field: 'unit', value }));
    const res = await post({ sample: id, context: ctxOf(id), edits });
    expect(res.status).toBe(200);
    let bill = applyConfirmations(sampleDraft(id), ctxOf(id));
    for (const e of edits) bill = editLine(bill, e.line, 'unit', e.value);
    expect(await res.json()).toEqual(JSON.parse(JSON.stringify(analyze(bill, snap))));
  });
  it('signature edit through the API: L3 quantity 3 → headline 0', async () => {
    const edits = [...Object.entries(unitsOf('A')).map(([line, value]) => ({ line, field: 'unit', value })), { line: 'L3', field: 'quantity', value: '3' }];
    const r = await (await post({ sample: 'A', context: ctxOf('A'), edits })).json();
    expect(r.headline.amount_cents).toBe(0);
  });
  it.each([
    ['unknown sample', { sample: 'Z', context: ctxOf('A') }],
    ['free-text field', { sample: 'A', context: ctxOf('A'), edits: [{ line: 'L1', field: 'description', value: 'John Doe acct 123' }] }],
    ['free text in unit', { sample: 'A', context: ctxOf('A'), edits: [{ line: 'L2', field: 'unit', value: 'Jane Roe' }] }],
    ['extra property', { sample: 'A', context: ctxOf('A'), name: 'Jane Roe' }],
    ['raw bill lines', { sample: 'A', context: ctxOf('A'), lines: [] }],
  ])('rejects %s with 400', async (_n, body) => { expect((await post(body)).status).toBe(400); });
  it('rejects unknown lines, non-JSON and oversized bodies', async () => {
    expect((await post({ sample: 'A', context: ctxOf('A'), edits: [{ line: 'L99', field: 'quantity', value: '1' }] })).status).toBe(400);
    expect((await post('sample=A', 'application/x-www-form-urlencoded')).status).toBe(415);
    expect((await post('x'.repeat(20_000))).status).toBe(413);
  });
});
