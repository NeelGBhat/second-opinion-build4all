'use client';
import type { Finding, ReceiptValue, ReferenceCitation } from '@/lib/engine/types';
import type { Bill } from '@/lib/schema/bill';
import { formatDate, formatValue, tm } from '@/lib/i18n';
import { useT, useWorksheet } from '@/lib/ui/store';
import { SummaryMark } from './marks';

const BENCHMARK = new Set(['price_benchmark', 'cash_price_question', 'negotiated_context', 'medicare_benchmark']);
export const isBenchmark = (f: Finding) => BENCHMARK.has(f.classification);

export function lineNumber(bill: Bill, id: string) { return bill.lines.findIndex((l) => l.id === id) + 1; }

export function focusLine(id: string) {
  const panel = document.getElementById('your-lines') as HTMLDetailsElement | null;
  if (panel) panel.open = true;
  requestAnimationFrame(() => (document.querySelector(`[data-testid="rs-qty-${id}"]`) as HTMLInputElement | null)?.focus());
}

function Values({ values }: { values: ReceiptValue[] }) {
  const t = useT();
  const { state } = useWorksheet();
  return (
    <dl className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm [overflow-wrap:anywhere]">
      {values.map((v, i) => (
        <div key={i} className="contents">
          <dt className="text-graphite">{t(v.label)}</dt>
          <dd className="num">
            {formatValue(v, state.locale)}
            {v.original && v.original !== formatValue(v, state.locale) && <span className="text-graphite"> ({t('receipt.printed_as')} “{v.original}”)</span>}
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
    <div className="grid gap-2 min-w-0 [overflow-wrap:anywhere]">
      <p className="font-bold">{c.title}{c.synthetic && <span className="ml-2 text-xs font-bold border border-ink px-1.5 py-0.5 align-middle rounded-[2px]">{t('receipt.synthetic_ref')}</span>}</p>
      <p className="text-sm text-graphite">{c.publisher}{c.version ? ` · ${t('receipt.version')} ${c.version}` : ''} · {c.effective_start ? t('receipt.effective', { from: c.effective_start }) : ''}{c.effective_end ? ` – ${d(c.effective_end)}` : ''}</p>
      {c.values.length > 0 && <Values values={c.values} />}
      <p className="text-sm text-graphite">{t('receipt.locator')}: <span className="num">{c.locator}</span></p>
      {c.url && <p className="text-sm"><a className="link break-all" href={c.url} target="_blank" rel="noopener noreferrer">{t('receipt.source_link')}</a> <span className="text-graphite">({d(c.effective_start)})</span></p>}
    </div>
  );
}

export function FindingCard({ f, bill, lead = false }: { f: Finding; bill: Bill; lead?: boolean }) {
  const t = useT();
  const { state } = useWorksheet();
  const bench = isBenchmark(f);
  const kindLabel = f.counts_toward_headline ? t('finding.counts') : bench ? t('finding.benchmark') : t('finding.question');
  const H = lead ? 'h3' : 'h4';
  return (
    <article aria-labelledby={`f-${f.id}`} className={`${lead ? 'border-2 border-ink p-3 sm:p-6 mt-3' : 'border-t-2 border-ink pt-4 pb-6 mt-6'}`}>
      <p className="text-sm text-graphite flex flex-wrap gap-x-3">
        <span className={`font-bold text-ink ${bench ? 'border border-ink px-1.5 rounded-[2px]' : 'hl hl-yellow'}`}>{kindLabel}</span>
        <span>{t(`rule.${f.rule}`)}</span>
        <span>{t('finding.lines', { lines: f.line_ids.map((id) => lineNumber(bill, id)).join(', ') || '—' })}</span>
        <span>{t(`evidence.${f.evidence}`)}</span>
      </p>
      <H id={`f-${f.id}`} className={`mt-2 display leading-tight [overflow-wrap:anywhere] ${lead ? 'text-[1.45rem] sm:text-[1.7rem]' : 'text-[1.25rem] sm:text-[1.35rem]'}`}>{tm(state.locale, f.title)}</H>
      <p className="mt-2 max-w-[70ch]">{tm(state.locale, f.explanation)}</p>
      {f.amount_cents !== null && (
        <p className="mt-2"><span className="text-graphite">{bench ? t('finding.difference') : t('finding.amount')}</span>{' '}
          <span className="print font-bold text-lg">{formatValue({ label: '', value: f.amount_cents, kind: 'money' }, state.locale)}</span>
          {!f.counts_toward_headline && <span className="text-graphite"> · {t('finding.not_added')}</span>}</p>
      )}
      <blockquote className="mt-4 max-w-[70ch] pen text-[1.2rem] [overflow-wrap:anywhere]">{tm(state.locale, f.question)}</blockquote>
      <details className="mt-3 group" open={lead}>
        <summary className="cursor-pointer text-pen font-bold text-lg underline underline-offset-4 decoration-[1.5px] inline-flex items-center min-h-10"><SummaryMark />{t('receipt.show')}</summary>
        <div className="mt-3 grid gap-6 lg:grid-cols-3 lg:divide-x lg:divide-rule border-2 border-pen rounded-[3px] p-3 sm:p-4 [&>section]:min-w-0 [&>section]:lg:pl-6 [&>section:first-child]:lg:pl-0">
          <section aria-label={t('receipt.your_bill')} className="grid content-start gap-3">
            <p className="font-semibold">{t('receipt.your_bill')}</p>
            {f.receipt.bill.map((b) => (
              <div key={b.line_id} className="grid gap-2">
                <p className="text-sm text-graphite">{t('receipt.line', { n: lineNumber(bill, b.line_id) })}{(() => { const l = bill.lines.find((x) => x.id === b.line_id); return l?.provenance.page ? ` · ${t('receipt.page_row', { page: l.provenance.page, row: l.provenance.row ?? null })}` : ''; })()}</p>
                <Values values={b.values} />
                {bill.lines.some((l) => l.id === b.line_id) && <button type="button" className="btn btn-quiet justify-self-start -ml-1" onClick={() => focusLine(b.line_id)}>{t('receipt.edit_line', { n: lineNumber(bill, b.line_id) })}</button>}
              </div>
            ))}
            {f.receipt.bill.length === 0 && <p className="text-sm text-graphite">{t('receipt.totals_only')}</p>}
          </section>
          <section aria-label={t('receipt.reference')} className="grid content-start gap-3">
            <p className="font-semibold">{t('receipt.reference')}</p>
            {f.receipt.reference ? <Citation c={f.receipt.reference} /> : <p className="text-sm text-graphite">{t('receipt.no_reference')}</p>}
          </section>
          <section aria-label={t('receipt.how')} className="grid content-start gap-3">
            <p className="font-semibold">{t('receipt.how')}</p>
            <p className="ink text-[1.3rem] leading-snug">{tm(state.locale, f.receipt.equation)}</p>
            <p className="text-sm">{tm(state.locale, f.receipt.method)}</p>
            {f.notes.length > 0 && <ul className="text-sm text-graphite list-disc pl-5 grid gap-1">{f.notes.map((n, i) => <li key={i}>{tm(state.locale, n)}</li>)}</ul>}
          </section>
        </div>
      </details>
    </article>
  );
}
