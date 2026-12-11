'use client';
import Link from 'next/link';
import { useMemo } from 'react';
import type { AnalysisResult, Unchecked } from '@/lib/engine/types';
import type { Bill } from '@/lib/schema/bill';
import { formatValue } from '@/lib/i18n';
import { useAnalysis } from '@/lib/ui/analysis';
import { useT, useWorksheet } from '@/lib/ui/store';
import { EmptyState } from '@/components/empty';
import { Citation, FindingCard, isBenchmark, lineNumber } from '@/components/finding';
import { MoneyInput, QtyInput } from '@/components/fields';
import { Highlight, SummaryMark } from '@/components/marks';
import { LineNotes } from '@/components/line-notes';
import { marksFor } from '@/lib/ui/marks';

export default function ResultsPage() {
  const t = useT();
  const a = useAnalysis();
  if (a.status === 'empty') return <EmptyState />;
  if (a.status === 'loading') return <p role="status" className="pt-6">{t('results.loading')}</p>;
  if (a.status === 'invalid') return (
    <div role="alert" className="pt-6 max-w-[60ch]"><h1 className="display text-title">{t('results.invalid_title')}</h1><p className="mt-3">{t('results.invalid_body')}</p>
      <Link className="btn btn-primary mt-5" href="/confirm">{t('results.back_confirm')}</Link></div>
  );
  return <Results bill={a.bill} r={a.result} />;
}

function Results({ bill, r }: { bill: Bill; r: AnalysisResult }) {
  const t = useT();
  const { state } = useWorksheet();
  const questions = r.findings.filter((f) => !isBenchmark(f));
  const bench = r.findings.filter(isBenchmark);
  const [lead, ...rest] = questions.length ? questions : bench;
  const others = questions.length ? rest : [];
  const benchList = questions.length ? bench : rest;
  const h = r.headline.amount_cents;

  return (
    <div className="sheet px-5 py-8 sm:px-10 sm:py-10">
      <section aria-labelledby="headline">
        <div aria-live="polite" aria-atomic="true">
          <h1 id="headline" className="display text-display max-w-[22ch]">
            {h > 0
              ? <Highlight key={h}>{t('results.headline_amount', { amount: h, count: r.headline.line_ids.length })}</Highlight>
              : r.findings.length > 0 ? t('results.headline_questions', { count: r.findings.length }) : <Highlight hue="green" key="none">{t('results.headline_none')}</Highlight>}
          </h1>
        </div>
        <p className="mt-3 max-w-[66ch] text-lg">{h > 0 ? t('results.headline_note') : t('results.headline_zero_note')}</p>
        <p className="mt-2 text-sm text-graphite">{state.source?.kind === 'sample' ? t('results.sample_label', { id: state.source.id }) : t('results.private_label')}</p>
      </section>

      <Coverage r={r} />

      <YourLines bill={bill} r={r} />

      {lead && (
        <section aria-labelledby="start-h" className="mt-10">
          <h2 id="start-h" className="display text-[1.6rem] leading-tight mb-2">{t('results.start_here')}</h2>
          <FindingCard f={lead} bill={bill} lead />
        </section>
      )}
      {others.length > 0 && (
        <section aria-labelledby="more-h" className="mt-8">
          <h2 id="more-h" className="display text-[1.6rem] leading-tight mb-2">{t('results.more_questions', { count: others.length })}</h2>
          {others.map((f) => <FindingCard key={f.id} f={f} bill={bill} />)}
        </section>
      )}

      {benchList.length > 0 && (
        <section aria-labelledby="bench-h" className="mt-10">
          <h2 id="bench-h" className="display text-[1.6rem] leading-tight">{t('results.benchmarks', { count: benchList.length })}</h2>
          <p className="mt-1 max-w-[70ch] text-graphite">{t('results.benchmarks_note')}</p>
          {benchList.map((f) => <FindingCard key={f.id} f={f} bill={bill} />)}
        </section>
      )}

      <Declined bill={bill} r={r} />

      <div className="mt-12 flex flex-wrap gap-3 border-t border-ink pt-6">
        <Link className="btn btn-primary" href="/letter">{t('results.to_letter')}</Link>
        <Link className="btn btn-secondary" href="/confirm">{t('results.back_confirm')}</Link>
      </div>
      <p className="mt-6 text-xs text-graphite num">{t('results.run_meta', { engine: r.engine_version, snapshot: r.snapshot_id, digest: r.bill_digest })}</p>
    </div>
  );
}

function Coverage({ r }: { r: AnalysisResult }) {
  const t = useT();
  const ran = r.checks.filter((c) => c.applicable);
  const na = r.checks.filter((c) => !c.applicable);
  return (
    <section aria-labelledby="cov-h" className="mt-8">
      <h2 id="cov-h" className="display text-[1.6rem] leading-tight">{t('results.coverage')}</h2>
      <p className="mt-1 max-w-[70ch]">{t('results.coverage_summary', { lines: r.counts.charge_lines, unchecked: r.counts.unchecked_lines, rules: ran.length })}</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full max-w-3xl text-sm num border-collapse">
          <caption className="sr-only">{t('results.coverage_caption')}</caption>
          <thead><tr className="border-b border-ink text-left"><th scope="col" className="py-1.5 pr-3 font-medium">{t('results.col_check')}</th>
            <th scope="col" className="py-1.5 px-3 text-right font-medium">{t('results.col_passed')}</th><th scope="col" className="py-1.5 px-3 text-right font-medium">{t('results.col_flagged')}</th>
            <th scope="col" className="py-1.5 pl-3 text-right font-medium">{t('results.col_unchecked')}</th></tr></thead>
          <tbody>
            {ran.map((c) => (
              <tr key={c.rule} className="border-b border-rule"><th scope="row" className="py-1.5 pr-3 text-left font-normal">{t(`rule.${c.rule}`)}</th>
                <td className="py-1.5 px-3 text-right">{c.passed > 0 ? <span className="hl hl-green">{c.passed}</span> : c.passed}</td><td className="py-1.5 px-3 text-right font-bold">{c.fired > 0 ? <span className="hl hl-yellow">{c.fired}</span> : c.fired}</td><td className="py-1.5 pl-3 text-right">{c.unchecked > 0 ? <span className="hl hl-pink">{c.unchecked}</span> : c.unchecked}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      {na.length > 0 && (
        <p className="mt-3 text-sm text-graphite max-w-[70ch]">{t('results.not_applicable')}{' '}
          {na.map((c, i) => <span key={c.rule}>{i > 0 ? '; ' : ''}{t(`rule.${c.rule}`)} ({t(`reason.${c.not_applicable_reason}`)})</span>)}</p>
      )}
    </section>
  );
}

/** The bill itself, marked by the engine and editable in place: change a number and the marks redraw. */
function YourLines({ bill, r }: { bill: Bill; r: AnalysisResult }) {
  const t = useT();
  const { dispatch } = useWorksheet();
  const charges = bill.lines.filter((l) => l.kind === 'charge' || l.kind === 'credit');
  return (
    <section id="your-lines" aria-labelledby="your-lines-h" className="mt-10">
      <h2 id="your-lines-h" className="display text-[1.6rem] leading-tight">{t('results.your_lines', { count: charges.length })}</h2>
      <p className="mt-1 max-w-[70ch] text-graphite">{t('results.your_lines_note')}</p>
      <ol className="mt-4 border-t-2 border-ink">
        {charges.map((l) => {
          const n = lineNumber(bill, l.id);
          const redraw = `${l.quantity}|${l.unit_price_cents}|${l.amount_cents}`;
          return (
            <li key={l.id} className="grid gap-x-4 gap-y-2 py-3 border-b border-rule sm:grid-cols-[2rem_minmax(0,1fr)_5.5rem_7rem_7rem] xl:grid-cols-[2rem_minmax(0,1fr)_5.5rem_7rem_7rem_16rem] sm:items-end">
              <span className="print text-graphite hidden sm:block pb-2.5">{n}</span>
              <p className="font-bold sm:pb-2.5 [overflow-wrap:anywhere]"><span className="sm:hidden print text-graphite mr-2 font-normal">{n}</span>{l.description || '—'} <span className="print text-graphite font-normal text-sm">{l.code}</span></p>
              <span className="grid grid-cols-3 gap-2 sm:contents">
                <QtyInput label={t('field.quantity')} value={l.quantity} invalidText={t('confirm.invalid_qty')} testId={`rs-qty-${l.id}`} edited={l.provenance.edited.includes('quantity')} onCommit={(v) => dispatch({ type: 'line', id: l.id, patch: { quantity: v } })} />
                <MoneyInput label={t('field.unit_price')} value={l.unit_price_cents} invalidText={t('confirm.invalid_money')} testId={`rs-price-${l.id}`} edited={l.provenance.edited.includes('unit_price_cents')} onCommit={(v) => dispatch({ type: 'line', id: l.id, patch: { unit_price_cents: v } })} />
                <MoneyInput label={t('field.amount')} value={l.amount_cents} invalidText={t('confirm.invalid_money')} testId={`rs-amount-${l.id}`} edited={l.provenance.edited.includes('amount_cents')} onCommit={(v) => dispatch({ type: 'line', id: l.id, patch: { amount_cents: v } })} />
              </span>
              <div className="sm:col-start-2 sm:col-span-4 xl:col-start-auto xl:col-span-1 xl:self-center xl:pl-2"><LineNotes line={l} marks={marksFor(r, l)} redraw={redraw} /></div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Lines the tool declined to check, grouped by reason, with any context shown (never as a finding). */
function Declined({ bill, r }: { bill: Bill; r: AnalysisResult }) {
  const t = useT();
  const { state } = useWorksheet();
  const groups = useMemo(() => {
    const m = new Map<string, Unchecked[]>();
    for (const u of r.unchecked) m.set(u.reason, [...(m.get(u.reason) ?? []), u]);
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [r.unchecked]);
  if (groups.length === 0) return null;
  return (
    <section aria-labelledby="declined-h" className="mt-10">
      <h2 id="declined-h" className="display text-[1.6rem] leading-tight">{t('results.declined', { count: r.counts.unchecked_lines })}</h2>
      <p className="mt-1 max-w-[70ch] text-graphite">{t('results.declined_note')}</p>
      <ul className="mt-4 grid gap-4 max-w-4xl">
        {groups.map(([reason, us]) => {
          const lineIds = [...new Set(us.flatMap((u) => u.line_ids))];
          const rules = [...new Set(us.map((u) => u.rule))];
          const ctx = us.find((u) => u.context.length > 0);
          return (
            <li key={reason} className="border-t border-rule-strong pt-3">
              <p className="font-medium">{t(`reason.${reason}`)}</p>
              <p className="text-sm text-graphite mt-1">
                {lineIds.length > 0 ? t('results.declined_lines', { lines: lineIds.map((id) => `${lineNumber(bill, id)} (${bill.lines.find((l) => l.id === id)?.description ?? id})`).join('; ') }) : t('results.declined_totals')}
                {' · '}{rules.map((x) => t(`rule.${x}`)).join(', ')}
              </p>
              {ctx && (
                <details className="mt-2 text-sm">
                  <summary className="cursor-pointer text-pen font-bold underline underline-offset-4"><SummaryMark />{t('results.context_values')}</summary>
                  <div className="mt-2 grid gap-2">
                    <p className="num">{ctx.context.map((v) => `${t(v.label)}: ${formatValue(v, state.locale)}`).join(' · ')}</p>
                    {ctx.citation && <Citation c={ctx.citation} />}
                  </div>
                </details>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
