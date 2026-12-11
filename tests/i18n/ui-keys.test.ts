import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { catalog, t } from '@/lib/i18n';
import { SAMPLE_IDS } from '@/lib/samples';
import manifest from '@/data/seed/manifest.json';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => { const p = path.join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.(tsx?|ts)$/.test(f) ? [p] : []; });
}
const sources = ['app', 'components', 'lib/ui', 'lib/letter'].flatMap(files);
const literal = new Set(sources.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/\bt\((?:locale, |state\.locale, )?'([\w.]+)'/g)].map((m) => m[1])));
/** Keys built from templates in the UI code. */
const families = [
  ...['nav.document', 'nav.confirm', 'nav.results', 'nav.letter', 'script.first', 'script.next', 'source.upload_ocr', 'source.upload_text', 'letter.copied_letter', 'letter.copied_script'],
  ...SAMPLE_IDS.flatMap((id) => [`sample.${id}.title`, `sample.${id}.desc`]),
  ...['validating', 'reading_pdf', 'loading_ocr', 'rendering_page', 'recognizing', 'building_table', 'done'].map((s) => `extract.stage.${s}`),
  ...['empty_file', 'unsupported_type', 'type_mismatch', 'too_large', 'too_many_pages', 'too_many_pixels', 'unreadable_image', 'encrypted', 'corrupt', 'aborted', 'timeout', 'ocr_failed'].map((c) => `extract.error.${c}`),
  ...['charge', 'credit', 'adjustment', 'payment'].map((k) => `kind.${k}`),
  ...['total_charges_cents', 'adjustments_cents', 'payments_cents', 'balance_due_cents'].map((k) => `totals.${k}`),
  ...['strong', 'moderate', 'weak'].map((k) => `evidence.${k}`),
  ...['sample', 'upload', 'manual', 'server'].flatMap((k) => [`about.mode_${k}`, `about.mode_${k}_body`]),
  ...manifest.sources.flatMap((s) => [`family.${s.family}`, `family.${s.family}.what`]),
];

describe('UI strings', () => {
  it('every key the screens use exists in English and Spanish', () => {
    const keys = [...literal, ...families];
    expect(literal.size).toBeGreaterThan(150);
    const missing = keys.flatMap((k) => (['en', 'es'] as const).filter((l) => !(k in catalog(l))).map((l) => `${l}:${k}`));
    expect(missing).toEqual([]);
  });
  it('plural forms pick .one for a count of 1', () => {
    expect(t('en', 'results.headline_amount', { amount: 10282, count: 1 })).toBe('Ask about $102.82 on one line');
    expect(t('es', 'results.headline_amount', { amount: 10282, count: 2 })).toBe('Pregunte por $102.82 en 2 líneas');
  });
});
