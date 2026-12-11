'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { AnalysisResult, Unchecked } from '@/lib/engine/types';
import type { Bill } from '@/lib/schema/bill';
import { formatMoney, formatValue } from '@/lib/i18n';
import { useAnalysis } from '@/lib/ui/analysis';
import { marksFor } from '@/lib/ui/marks';
import { useT, useWorksheet } from '@/lib/ui/store';
import { EmptyState } from '@/components/empty';
import { Citation, FindingCard, isBenchmark, lineNumber } from '@/components/finding';
import { MoneyInput, QtyInput } from '@/components/fields';
import { LineNotes } from '@/components/line-notes';
import { Odometer, flow } from '@/components/fx';
import { DisclosureSummary, SectionTitle, Status, StatusIcon, WRAP } from '@/components/ui';

export default function ResultsPage() {
  const t = useT();
  const a = useAnalysis();
  if (a.status === 'empty') return <EmptyState />;
  if (a.status === 'loading') return <div className={WRAP}><p role="status" className="pt-12 text-slate">{t('results.loading')}</p></div>;
  if (a.status === 'invalid') return (
    <div className={WRAP}>
      <div role="alert" className="mt-12 max-w-[60ch] surface p-6 sm:p-8">
        <h1 className="serif text-page">{t('results.invalid_title')}</h1>
        <p className="mt-3 text-slate">{t('results.invalid_body')}</p>
        <Link className="btn btn-primary mt-6" href="/confirm">{t('results.back_confirm')}</Link>
      </div>
    </div>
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
  const okLines = bill.lines.filter((l) => marksFor(r, l).arithmetic === 'ok').length;
  const amountRef = useRef<HTMLParagraphElement>(null);
  const prevH = useRef(h);
  /* When an edit on this page changes the amount, show it travelling from the field you edited. */
  useEffect(() => {
    if (prevH.current !== h) flow(document.activeElement, amountRef.current);
    prevH.current = h;
  }, [h]);

  return (
    <div className={`${WRAP} pb-28 lg:pb-0`}>
      <header className="pt-8 sm:pt-12 pb-8 max-w-[50rem]">
        <p className="sr-only">{t('app.step', { n: 3 })}</p>
        <div aria-live="polite" aria-atomic="true">
          <h1 id="headline" className="serif text-page">{h > 0 ? t('results.headline_amount', { amount: h, count: r.headline.line_ids.length })
            : r.findings.length > 0 ? t('results.headline_questions', { count: r.findings.length }) : t('results.headline_none')}</h1>
        </div>
        <p className="mt-3 text-[1.0625rem] text-slate max-w-[62ch]">{h > 0 ? t('results.headline_note') : t('results.headline_zero_note')}</p>
        <p className="mt-3 text-[0.85rem] text-slate">{state.source?.kind === 'sample' ? t('results.sample_label', { id: state.source.id }) : t('results.private_label')}</p>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-12 items-start">
        <div className="min-w-0 grid grid-cols-[minmax(0,1fr)] gap-14">
          {lead && (
            <section aria-labelledby="start-h">
              <SectionTitle id="start-h">{t('results.start_here')}</SectionTitle>
              <div className="mt-4"><FindingCard f={lead} bill={bill} lead /></div>
            </section>
          )}

          <YourLines bill={bill} r={r} />

          {others.length > 0 && (
            <section aria-labelledby="more-h">
              <SectionTitle id="more-h">{t('results.more_questions', { count: others.length })}</SectionTitle>
              {others.map((f) => <FindingCard key={f.id} f={f} bill={bill} />)}
            </section>
          )}

          {benchList.length > 0 && (
            <section aria-labelledby="bench-h">
              <SectionTitle id="bench-h" note={t('results.benchmarks_note')}>{t('results.benchmarks', { count: benchList.length })}</SectionTitle>
              {benchList.map((f) => <FindingCard key={f.id} f={f} bill={bill} />)}
            </section>
          )}

          <Coverage r={r} />
          <Declined bill={bill} r={r} />
          <p className="text-[0.75rem] text-slate num [overflow-wrap:anywhere]">{t('results.run_meta', { engine: r.engine_version, snapshot: r.snapshot_id, digest: r.bill_digest })}</p>
        </div>

        {/* One summary: a sticky rail on wide screens, a bottom action bar within thumb reach on phones. */}
        <aside aria-label={t('results.summary_label')}
          className="mobile-bar fixed inset-x-0 bottom-0 z-20 action-bar border-t border-line bg-surface px-5 pt-3 shadow-[0_-8px_24px_-16px_rgb(23_33_31/0.25)] lg:sticky lg:top-24 lg:z-auto lg:border lg:rounded-[14px] lg:p-6 lg:shadow-[var(--shadow-raised)]">
          <div className="flex items-center justify-between gap-4 lg:block">
            <div>
              <p className="text-[0.78rem] lg:text-[0.85rem] font-medium text-slate">{t('home.ask_total')}</p>
              <p ref={amountRef} className={`num font-semibold tracking-[-0.03em] leading-none mt-1 text-[1.6rem] lg:text-metric transition-colors duration-500 ${h > 0 ? 'text-amber' : 'text-emerald'}`}><Odometer value={formatMoney(h, state.locale)} /></p>
              <p className="hidden lg:block mt-2 text-[0.8rem] text-slate">{t('home.ask_total_note')}</p>
            </div>
            <dl className="hidden lg:grid gap-2.5 mt-6 pt-5 border-t border-line text-[0.92rem]">
              {([{ k: 'ask', label: t('results.m_questions'), n: r.findings.length }, { k: 'ok', label: t('results.m_ok'), n: okLines }, { k: 'unchecked', label: t('results.m_unchecked'), n: r.counts.unchecked_lines }] as const).map((x) => (
                <div key={x.k} className="flex items-center gap-2.5"><StatusIcon kind={x.k} className="size-4.5" /><dt className="flex-1 text-slate">{x.label}</dt><dd className="num font-semibold">{x.n}</dd></div>
              ))}
            </dl>
            <div className="lg:mt-6 grid gap-2">
              <Link data-magnetic className="btn btn-primary lg:w-full" href="/letter">{t('results.to_letter')}</Link>
              <Link className="hidden lg:inline-flex btn btn-secondary w-full" href="/confirm"><ArrowLeft aria-hidden="true" />{t('results.back_confirm')}</Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Coverage({ r }: { r: AnalysisResult }) {
  const t = useT();
  const ran = r.checks.filter((c) => c.applicable);
  const na = r.checks.filter((c) => !c.applicable);
  const cell = (n: number, kind: 'ok' | 'ask' | 'unchecked') => (n > 0 ? <span className="inline-flex items-center justify-end gap-1.5"><StatusIcon kind={kind} className="size-3.5" /><span className="font-semibold">{n}</span></span> : <span className="text-slate">0</span>);
  return (
    <section aria-labelledby="cov-h">
      <SectionTitle id="cov-h" note={t('results.coverage_summary', { lines: r.counts.charge_lines, unchecked: r.counts.unchecked_lines, rules: ran.length })}>{t('results.coverage')}</SectionTitle>
      <div className="mt-5 surface overflow-x-auto">
        <table className="w-full text-[0.92rem] num border-collapse min-w-[30rem]">
          <caption className="sr-only">{t('results.coverage_caption')}</caption>
          <thead><tr className="border-b border-line text-left text-[0.8rem] text-slate bg-porcelain/60">
            <th scope="col" className="py-2.5 px-5 font-medium">{t('results.col_check')}</th>
            <th scope="col" className="py-2.5 px-4 text-right font-medium">{t('results.col_passed')}</th>
            <th scope="col" className="py-2.5 px-4 text-right font-medium">{t('results.col_flagged')}</th>
            <th scope="col" className="py-2.5 px-5 text-right font-medium">{t('results.col_unchecked')}</th></tr></thead>
          <tbody>
            {ran.map((c) => (
              <tr key={c.rule} className="border-b border-line last:border-b-0">
                <th scope="row" className="py-2.5 px-5 text-left font-normal">{t(`rule.${c.rule}`)}</th>
                <td className="py-2.5 px-4 text-right">{cell(c.passed, 'ok')}</td>
                <td className="py-2.5 px-4 text-right">{cell(c.fired, 'ask')}</td>
                <td className="py-2.5 px-5 text-right">{cell(c.unchecked, 'unchecked')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {na.length > 0 && (
        <p className="mt-3 text-[0.85rem] text-slate max-w-[70ch]">{t('results.not_applicable')}{' '}
          {na.map((c, i) => <span key={c.rule}>{i > 0 ? '; ' : ''}{t(`rule.${c.rule}`)} ({t(`reason.${c.not_applicable_reason}`)})</span>)}</p>
      )}
    </section>
  );
}

/** The bill itself, with the engine's status beside each editable line: change a number and everything updates. */
function YourLines({ bill, r }: { bill: Bill; r: AnalysisResult }) {
  const t = useT();
  const { dispatch } = useWorksheet();
  const charges = bill.lines.filter((l) => l.kind === 'charge' || l.kind === 'credit');
  return (
    <section id="your-lines" aria-labelledby="your-lines-h" className="scroll-mt-24">
      <SectionTitle id="your-lines-h" note={t('results.your_lines_note')}>{t('results.your_lines', { count: charges.length })}</SectionTitle>
      <ol className="mt-5 surface divide-y divide-line">
        {charges.map((l) => {
          const n = lineNumber(bill, l.id);
          const redraw = `${l.quantity}|${l.unit_price_cents}|${l.amount_cents}`;
          return (
            <li key={l.id} className="grid gap-x-4 gap-y-3 px-4 sm:px-5 py-4 sm:grid-cols-[1.5rem_minmax(0,1fr)_5rem_6.5rem_6.5rem] xl:grid-cols-[1.5rem_minmax(0,1fr)_5rem_6.5rem_6.5rem_13rem] sm:items-end">
              <span className="num text-slate hidden sm:block pb-3 text-[0.9rem]">{n}</span>
              <div className="sm:pb-2.5 min-w-0">
                <p className="font-medium text-[0.95rem] leading-snug [overflow-wrap:anywhere]"><span className="sm:hidden num text-slate mr-2 font-normal">{n}</span>{l.description || '—'}</p>
                {l.code && <p className="code text-[0.78rem] text-slate mt-0.5">{l.code}</p>}
              </div>
              <span className="grid grid-cols-3 gap-2 sm:contents">
                <QtyInput label={t('field.quantity')} value={l.quantity} invalidText={t('confirm.invalid_qty')} testId={`rs-qty-${l.id}`} edited={l.provenance.edited.includes('quantity')} onCommit={(v) => dispatch({ type: 'line', id: l.id, patch: { quantity: v } })} />
                <MoneyInput label={t('field.unit_price')} value={l.unit_price_cents} invalidText={t('confirm.invalid_money')} testId={`rs-price-${l.id}`} edited={l.provenance.edited.includes('unit_price_cents')} onCommit={(v) => dispatch({ type: 'line', id: l.id, patch: { unit_price_cents: v } })} />
                <MoneyInput label={t('field.amount')} value={l.amount_cents} invalidText={t('confirm.invalid_money')} testId={`rs-amount-${l.id}`} edited={l.provenance.edited.includes('amount_cents')} onCommit={(v) => dispatch({ type: 'line', id: l.id, patch: { amount_cents: v } })} />
              </span>
              <div className="sm:col-start-2 sm:col-span-4 xl:col-start-auto xl:col-span-1 xl:self-center"><LineNotes line={l} marks={marksFor(r, l)} redraw={redraw} /></div>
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
    <section aria-labelledby="declined-h">
      <SectionTitle id="declined-h" note={t('results.declined_note')}>{t('results.declined', { count: r.counts.unchecked_lines })}</SectionTitle>
      <ul className="mt-5 surface divide-y divide-line">
        {groups.map(([reason, us]) => {
          const lineIds = [...new Set(us.flatMap((u) => u.line_ids))];
          const rules = [...new Set(us.map((u) => u.rule))];
          const ctx = us.find((u) => u.context.length > 0);
          return (
            <li key={reason} className="px-5 py-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
              <StatusIcon kind="unchecked" className="size-5 mt-0.5" />
              <div className="min-w-0">
                <p className="font-medium">{t(`reason.${reason}`)}</p>
                <p className="text-[0.88rem] text-slate mt-1">
                  {lineIds.length > 0 ? t('results.declined_lines', { lines: lineIds.map((id) => `${lineNumber(bill, id)} (${bill.lines.find((l) => l.id === id)?.description ?? id})`).join('; ') }) : t('results.declined_totals')}
                </p>
                <p className="mt-2 flex flex-wrap gap-1.5">{rules.map((x) => <Status key={x} kind="unchecked">{t(`rule.${x}`)}</Status>)}</p>
                {ctx && (
                  <details className="mt-2 text-[0.9rem]">
                    <DisclosureSummary className="text-teal font-semibold max-w-max pr-2">{t('results.context_values')}</DisclosureSummary>
                    <div className="mt-2 grid gap-3 rounded-[12px] bg-porcelain border border-line p-4">
                      <p className="num">{ctx.context.map((v) => `${t(v.label)}: ${formatValue(v, state.locale)}`).join('; ')}</p>
                      {ctx.citation && <Citation c={ctx.citation} />}
                    </div>
                  </details>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
