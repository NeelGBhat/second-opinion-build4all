/**
 * Deterministic inquiry letter and call script, built only from fired findings and their receipts.
 * Placeholders in [brackets] are for the patient to fill in on paper or in the editable text; nothing is sent.
 */
import type { AnalysisResult, Finding } from '../engine/types';
import type { Bill } from '../schema/bill';
import { t, tm, type Locale } from '../i18n';

/** Rules whose findings are questions for the billing office. R7 and R9 are context only and stay out. */
const LETTER_RULES = new Set(['R4', 'R1', 'R2', 'R3', 'R8', 'R5', 'R6', 'R10']);
const ORDER = ['R4', 'R1', 'R2', 'R3', 'R8', 'R5', 'R6', 'R10'];

export function letterFindings(r: AnalysisResult): Finding[] {
  return r.findings.filter((f) => LETTER_RULES.has(f.rule)).sort((a, b) => ORDER.indexOf(a.rule) - ORDER.indexOf(b.rule));
}

/** Changes whenever the questions, amounts or language change; used to warn that an edited letter is stale. */
export function letterBasis(r: AnalysisResult, locale: Locale): string {
  return `${locale}|${r.headline.amount_cents}|${letterFindings(r).map((f) => `${f.id}:${f.amount_cents}`).join(',')}`;
}

function lineRef(bill: Bill, f: Finding, locale: Locale): string {
  return f.line_ids.map((id) => {
    const l = bill.lines.find((x) => x.id === id);
    if (!l) return id;
    const n = bill.lines.indexOf(l) + 1;
    const p = { n, date: l.service_date, description: l.description, amount: l.amount_cents };
    return l.code ? t(locale, 'letter.line_ref', { ...p, code: l.code }) : t(locale, 'letter.line_ref_nocode', p);
  }).join('; ');
}

function sourceRef(f: Finding, locale: Locale): string | null {
  const c = f.receipt.reference;
  if (!c) return null;
  // Reference titles and versions come from the source files verbatim; tidy their punctuation for a letter.
  const p = { title: c.title.trim().replace(/[.;,]+$/, ''), publisher: c.publisher, date: c.effective_start ?? null, url: c.url ?? '' };
  return c.version ? t(locale, 'letter.source', { ...p, version: c.version.replace(/\s*·\s*/g, ', ') }) : t(locale, 'letter.source_nover', p);
}

export function buildLetter(bill: Bill, r: AnalysisResult, locale: Locale): string {
  const fs = letterFindings(r);
  const out: string[] = [
    t(locale, 'letter.sender'), '', t(locale, 'letter.date_placeholder'), '',
    t(locale, 'letter.to', { hospital: bill.hospital_name ?? t(locale, 'letter.hospital_placeholder') }),
    t(locale, 'letter.account'),
    !bill.service_from ? t(locale, 'letter.dates_unknown')
      : !bill.service_to || bill.service_to === bill.service_from ? t(locale, 'letter.date_single', { date: bill.service_from })
      : t(locale, 'letter.dates', { from: bill.service_from, to: bill.service_to }),
    '', t(locale, 'letter.subject'), '', t(locale, 'letter.greeting'), '', t(locale, 'letter.intro'), '',
  ];
  if (fs.length === 0) out.push(t(locale, 'letter.no_questions'), '');
  fs.forEach((f, i) => {
    out.push(`${i + 1}. ${tm(locale, f.question)}`);
    out.push(`   ${t(locale, 'letter.about')} ${lineRef(bill, f, locale)}`);
    out.push(`   ${t(locale, 'letter.how')} ${tm(locale, f.receipt.equation)}`);
    const src = sourceRef(f, locale);
    if (src) out.push(`   ${src}`);
    out.push('');
  });
  if (r.headline.amount_cents > 0) out.push(t(locale, 'letter.headline', { amount: r.headline.amount_cents }), '');
  out.push(t(locale, 'letter.request'), '', t(locale, 'letter.closing'), t(locale, 'letter.signature'));
  return out.join('\n');
}

export function buildScript(bill: Bill, r: AnalysisResult, locale: Locale): string {
  const fs = letterFindings(r);
  const lines = [t(locale, 'script.open', { date: bill.service_from ?? null }), fs.length ? t(locale, 'script.count', { count: fs.length }) : t(locale, 'script.none')];
  fs.slice(0, 3).forEach((f, i) => lines.push(`${t(locale, i === 0 ? 'script.first' : 'script.next')} ${tm(locale, f.question)}`));
  if (fs.length > 3) lines.push(t(locale, 'script.more', { count: fs.length - 3 }));
  lines.push(t(locale, 'script.ask'), t(locale, 'script.note'), t(locale, 'script.close'));
  return lines.join('\n\n');
}

