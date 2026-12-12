import { describe, it, expect } from 'vitest';
import snapshot from '@/data/seed/reference-snapshot.json';
import { searchPrices } from '@/lib/prices';
import { buildRequestLetter } from '@/lib/letter/request';
import type { HospitalItem } from '@/lib/schema/reference';

const items = snapshot.hospital_items as unknown as HospitalItem[];

describe('price lookup', () => {
  it('a full code returns that code only, with the prices in the file', () => {
    const r = searchPrices(items, ' j0780 ');
    expect(r.codes).toBe(1);
    expect(r.groups[0].code).toBe('J0780');
    expect(r.groups[0].rows[0]).toMatchObject({ gross_cents: 10282, cash_cents: 6684, drug_unit: '10.0000', drug_unit_type: 'ME' });
    expect(r.groups[0].rows[0].source_lines.length).toBeGreaterThan(0);
  });
  it('words must all match the description', () => {
    const r = searchPrices(items, 'prochlorperazine injection', 50);
    expect(r.codes).toBeGreaterThan(0);
    for (const g of r.groups) for (const row of g.rows) expect(row.description).toMatch(/PROCHLORPERAZINE/);
  });
  it('returns nothing for a short or unknown query, and never invents a row', () => {
    expect(searchPrices(items, 'j')).toEqual({ groups: [], codes: 0 });
    expect(searchPrices(items, 'Z9999')).toEqual({ groups: [], codes: 0 });
    expect(searchPrices(items, 'zzzz not a thing')).toEqual({ groups: [], codes: 0 });
  });
  it('caps the groups shown but reports how many codes matched, in code order', () => {
    const r = searchPrices(items, 'injection', 5);
    expect(r.groups).toHaveLength(5);
    expect(r.codes).toBeGreaterThan(5);
    expect(r.groups.map((g) => g.code)).toEqual([...r.groups.map((g) => g.code)].sort());
  });
  it('merges rows the file repeats with the same description, unit and prices', () => {
    for (const g of searchPrices(items, 'injection', 500).groups) {
      const keys = g.rows.map((x) => `${x.description}|${x.drug_unit}|${x.drug_unit_type}|${x.gross_cents}|${x.cash_cents}`);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });
});

describe('itemized bill request letter', () => {
  it('asks for an itemized statement in both languages and keeps the placeholders', () => {
    const en = buildRequestLetter('en');
    const es = buildRequestLetter('es');
    expect(en).toContain('Re: Request for an itemized statement');
    expect(en).toContain('[Account number]');
    expect(en).toMatch(/1\. .+\n2\. .+\n3\. .+\n4\. /);
    expect(es).toContain('[Número de cuenta]');
    expect(es).not.toBe(en);
    expect(en).not.toMatch(/overcharg|owed|fraud/i);
  });
});
