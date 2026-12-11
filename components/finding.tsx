'use client';
import { ArrowUpRight, PencilLine } from 'lucide-react';
import type { Finding, ReceiptValue, ReferenceCitation } from '@/lib/engine/types';
import type { Bill } from '@/lib/schema/bill';
import { formatDate, formatMoney, formatValue, tm } from '@/lib/i18n';
import { useT, useWorksheet } from '@/lib/ui/store';
import { DisclosureSummary, Status } from './ui';
import { motion } from 'motion/react';

const BENCHMARK = new Set(['price_benchmark', 'cash_price_question', 'negotiated_context', 'medicare_benchmark']);
export const isBenchmark = (f: Finding) => BENCHMARK.has(f.classification);

export function lineNumber(bill: Bill, id: string) { return bill.lines.findIndex((l) => l.id === id) + 1; }

export function focusLine(id: string) {
  const input = document.querySelector(`[data-testid="rs-qty-${id}"]`) as HTMLInputElement | null;
  input?.scrollIntoView({ block: 'center' });
  input?.focus({ preventScroll: true });
}

function Values({ values }: { values: ReceiptValue[] }) {
  const t = useT();
  const { state } = useWorksheet();
  return (
    <dl className="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[0.88rem] [overflow-wrap:anywhere]">
      {values.map((v, i) => (
        <div key={i} className="contents">
          <dt className="text-slate">{t(v.label)}</dt>
          <dd className="num">
            {formatValue(v, state.locale)}
            {v.original && v.original !== formatValue(v, state.locale) && <span className="text-slate"> ({t('receipt.printed_as')} “{v.original}”)</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function Citation({ c }: { c: ReferenceCitation }) {
  const t = useT();
  const { state } = useWorksheet();
  const d = (x: string | null) => (x ? formatDate(x, state.locale) : '—');
  return (
    <div className="grid gap-2.5 min-w-0 [overflow-wrap:anywhere]">
      <p className="font-semibold leading-snug">{c.title}{c.synthetic && <Status kind="unchecked" className="ml-2 align-middle">{t('receipt.synthetic_ref')}</Status>}</p>
      <p className="text-[0.85rem] text-slate">{c.publisher}{c.version ? `, ${t('receipt.version')} ${c.version}` : ''}{c.effective_start ? `, ${t('receipt.effective', { from: c.effective_start })}` : ''}{c.effective_end ? ` – ${d(c.effective_end)}` : ''}</p>
      {c.values.length > 0 && <Values values={c.values} />}
      <p className="text-[0.85rem] text-slate">{t('receipt.locator')}: <span className="num text-charcoal">{c.locator}</span></p>
      {c.url && <p className="text-[0.88rem]"><a className="link inline-flex items-center gap-1 break-all" href={c.url} target="_blank" rel="noopener noreferrer">{t('receipt.source_link')}<ArrowUpRight aria-hidden="true" className="size-3.5" /></a> <span className="text-slate">({d(c.effective_start)})</span></p>}
    </div>
  );
}

/** Your unit price beside the published one, as horizontal bars with the numbers written out. */
function Comparison({ f }: { f: Finding }) {
  const t = useT();
  const { state } = useWorksheet();
  const mine = f.receipt.bill[0]?.values.find((v) => v.label === 'field.unit_price');
  const ref = f.receipt.reference?.values.find((v) => v.kind === 'money' || v.kind === 'mills');
  if (!mine || typeof mine.value !== 'number' || !ref || typeof ref.value !== 'number') return null;
  const refCents = ref.kind === 'mills' ? Math.round(ref.value / 10) : ref.value;
  const max = Math.max(mine.value, refCents, 1);
  const rows = [
    { label: t('finding.your_price'), cents: mine.value, bar: 'bg-amber/80' },
    { label: t(ref.label), cents: refCents, bar: 'bg-teal/75' },
  ];
  return (
    <figure className="mt-5 grid gap-3 max-w-[34rem]">
      <figcaption className="text-[0.8rem] font-medium text-slate">{t('finding.compare_label')}</figcaption>
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto] items-center gap-3 text-[0.88rem]">
          <span className="text-slate truncate">{r.label}</span>
          <span className="h-2.5 rounded-full bg-stone overflow-hidden"><motion.span className={`block h-full rounded-full ${r.bar} origin-left transition-[width] duration-500`} style={{ width: `${(r.cents / max) * 100}%` }}
            initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 90, damping: 18, delay: 0.1 }} /></span>
          <span className="num font-medium">{formatMoney(r.cents, state.locale)}</span>
        </div>
      ))}
    </figure>
  );
}

export function FindingCard({ f, bill, lead = false }: { f: Finding; bill: Bill; lead?: boolean }) {
  const t = useT();
  const { state } = useWorksheet();
  const bench = isBenchmark(f);
  const kindLabel = f.counts_toward_headline ? t('finding.counts') : bench ? t('finding.benchmark') : t('finding.question');
  const H = lead ? 'h3' : 'h4';
  return (
    <article aria-labelledby={`f-${f.id}`} className={`surface-raised p-5 sm:p-7 ${lead ? '' : 'mt-4'}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <Status kind={bench ? 'info' : 'ask'} className="!whitespace-normal">{kindLabel}</Status>
        {f.amount_cents !== null && (
          <p className="text-right leading-tight">
            <span className="sr-only">{bench ? t('finding.difference') : t('finding.amount')} </span>
            <span className="num text-[1.6rem] font-medium tracking-[-0.02em]">{formatValue({ label: '', value: f.amount_cents, kind: 'money' }, state.locale)}</span>
            {!f.counts_toward_headline && <span className="block text-[0.78rem] text-slate">{t('finding.not_added')}</span>}
          </p>
        )}
      </div>
      <H id={`f-${f.id}`} className={`mt-3 font-semibold tracking-[-0.01em] leading-snug [overflow-wrap:anywhere] ${lead ? 'text-[1.25rem] sm:text-[1.375rem]' : 'text-[1.125rem] sm:text-[1.2rem]'}`}>{tm(state.locale, f.title)}</H>
      <p className="mt-2 text-[0.85rem] text-slate-deep flex flex-wrap gap-2">
        <span className="rounded-[6px] bg-stone px-2 py-0.5">{t(`rule.${f.rule}`)}</span>
        <span className="rounded-[6px] bg-stone px-2 py-0.5">{t('finding.lines', { lines: f.line_ids.map((id) => lineNumber(bill, id)).join(', ') || '—' })}</span>
        <span className="rounded-[6px] bg-stone px-2 py-0.5">{t(`evidence.${f.evidence}`)}</span>
      </p>
      <p className="mt-4 max-w-[68ch] text-[0.98rem]">{tm(state.locale, f.explanation)}</p>
      {bench && <Comparison f={f} />}
      <div className="mt-5 rounded-[12px] bg-sage/70 px-4 py-3.5 sm:px-5 max-w-[72ch]">
        <p className="text-[0.78rem] font-semibold text-teal">{t('finding.ask_label')}</p>
        <blockquote className="mt-1 text-[1rem] leading-relaxed text-teal-ink [overflow-wrap:anywhere]">{tm(state.locale, f.question)}</blockquote>
      </div>
      <details className="mt-4 group" open={lead}>
        <DisclosureSummary className="text-teal font-semibold px-1 -mx-1 hover:bg-sage/50 transition-colors duration-150 max-w-max pr-3">{t('receipt.show')}</DisclosureSummary>
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-2 md:gap-x-8 rounded-[12px] border border-line bg-porcelain p-4 sm:p-6 [&>section]:min-w-0">
          <section aria-label={t('receipt.your_bill')} className="grid content-start gap-3 md:col-span-2 pb-6 border-b border-line">
            <p className="text-[0.8rem] font-semibold text-slate">{t('receipt.your_bill')}</p>
            {f.receipt.bill.map((b) => (
              <div key={b.line_id} className="grid gap-2.5">
                <p className="text-[0.85rem] text-slate">{t('receipt.line', { n: lineNumber(bill, b.line_id) })}{(() => { const l = bill.lines.find((x) => x.id === b.line_id); return l?.provenance.page ? `, ${t('receipt.page_row', { page: l.provenance.page, row: l.provenance.row ?? null })}` : ''; })()}</p>
                <Values values={b.values} />
                {bill.lines.some((l) => l.id === b.line_id) && <button type="button" className="btn btn-tertiary btn-sm justify-self-start -ml-3" onClick={() => focusLine(b.line_id)}><PencilLine aria-hidden="true" />{t('receipt.edit_line', { n: lineNumber(bill, b.line_id) })}</button>}
              </div>
            ))}
            {f.receipt.bill.length === 0 && <p className="text-[0.88rem] text-slate">{t('receipt.totals_only')}</p>}
          </section>
          <section aria-label={t('receipt.reference')} className="grid content-start gap-3">
            <p className="text-[0.8rem] font-semibold text-slate">{t('receipt.reference')}</p>
            {f.receipt.reference ? <Citation c={f.receipt.reference} /> : <p className="text-[0.88rem] text-slate">{t('receipt.no_reference')}</p>}
          </section>
          <section aria-label={t('receipt.how')} className="grid content-start gap-3">
            <p className="text-[0.8rem] font-semibold text-slate">{t('receipt.how')}</p>
            <p className="num text-[1.1rem] font-medium leading-snug [overflow-wrap:anywhere]">{tm(state.locale, f.receipt.equation)}</p>
            <p className="text-[0.88rem]">{tm(state.locale, f.receipt.method)}</p>
            {f.notes.length > 0 && <ul className="text-[0.85rem] text-slate list-disc pl-5 grid gap-1">{f.notes.map((n, i) => <li key={i}>{tm(state.locale, n)}</li>)}</ul>}
          </section>
        </div>
      </details>
    </article>
  );
}
