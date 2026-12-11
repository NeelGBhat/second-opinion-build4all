'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import manifest from '@/data/seed/manifest.json';
import { analyze } from '@/lib/engine';
import type { AnalysisResult } from '@/lib/engine/types';
import { applyConfirmations } from '@/lib/confirm/apply';
import { formatDate, formatMoney } from '@/lib/i18n';
import { SAMPLE_CONTEXT, SAMPLE_META, sampleDraft } from '@/lib/samples';
import type { Bill, BillLine } from '@/lib/schema/bill';
import { useSnapshot } from '@/lib/ui/analysis';
import { UNKNOWN_CONTEXT, useT, useWorksheet } from '@/lib/ui/store';
import { Arrow, Circled, Highlight, Tick } from '@/components/marks';

const MRF_DATE = manifest.sources.find((s) => s.family === 'HOSPITAL_MRF')?.effective_start ?? null;
const CTX = { ...UNKNOWN_CONTEXT, ...SAMPLE_CONTEXT.A };
const DEMO_LINE = 'L3';
const PRICE_RULES = new Set(['R5', 'R6', 'R9']);

type Marks = { arithmetic: 'ask' | 'ok' | null; question: boolean; priceUnchecked: boolean };

/** What the engine found on each line, reduced to the marks a person would make with highlighters. */
function marksFor(r: AnalysisResult, line: BillLine): Marks {
  const on = (ids: string[]) => ids.includes(line.id);
  const r4 = r.findings.some((f) => f.rule === 'R4' && on(f.line_ids));
  const r4Unchecked = r.unchecked.some((u) => u.rule === 'R4' && on(u.line_ids));
  const question = r.findings.some((f) => f.classification === 'supply_question' && on(f.line_ids));
  return {
    arithmetic: r4 ? 'ask' : r4Unchecked || line.kind !== 'charge' ? null : 'ok',
    question,
    priceUnchecked: r.unchecked.some((u) => PRICE_RULES.has(u.rule) && on(u.line_ids)),
  };
}

export default function Home() {
  const t = useT();
  return (
    <div className="grid gap-8 sm:gap-10">
      <SampleSheet />
      <section aria-labelledby="home-how" className="sheet px-5 py-8 sm:px-10 sm:py-10">
        <h2 id="home-how" className="sr-only">{t('home.back_label')}</h2>
        <div className="grid gap-10 md:grid-cols-2 md:gap-14">
          <div>
            <h3 className="display text-2xl sm:text-[1.9rem] leading-tight">{t('home.how_title')}</h3>
            <ol className="mt-5 grid gap-4">
              {(['home.how_1', 'home.how_2', 'home.how_3', 'home.how_4'] as const).map((k, i) => (
                <li key={k} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-2 max-w-[62ch]">
                  <span className="pen text-2xl leading-none pt-0.5" aria-hidden="true">{i + 1}</span>
                  <span>{t(k)}</span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h3 className="display text-2xl sm:text-[1.9rem] leading-tight">{t('home.limits_title')}</h3>
            <ul className="mt-5 grid gap-4 max-w-[62ch]">
              {(['home.limit_1', 'home.limit_2', 'home.limit_3', 'home.limit_4'] as const).map((k) => (
                <li key={k} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-2">
                  <svg viewBox="0 0 24 24" className="size-5 mt-1" aria-hidden="true"><path className="pen-stroke" d="M5 12.5 C9 12 14 11.6 19 12" /></svg>
                  <span>{t(k)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-6"><Link className="link" href="/about-the-data">{t('home.about_link')}</Link></p>
          </div>
        </div>
      </section>
    </div>
  );
}

/** Sample bill A as a statement sheet, marked up by the real engine running in this tab. */
function SampleSheet() {
  const t = useT();
  const { state, dispatch } = useWorksheet();
  const router = useRouter();
  const locale = state.locale;
  const snapshot = useSnapshot();
  const openSample = () => {
    dispatch({ type: 'load', source: { kind: 'sample', id: 'A' }, bill: sampleDraft('A'), context: CTX });
    router.push('/confirm');
  };
  const draft = useMemo(() => sampleDraft('A'), []);
  const printedQty = draft.lines.find((l) => l.id === DEMO_LINE)?.quantity ?? '1';
  const [qty, setQty] = useState(Number(printedQty));

  const bill: Bill = useMemo(() => {
    const lines = draft.lines.map((l) => (l.id === DEMO_LINE ? { ...l, quantity: String(qty) } : l));
    return applyConfirmations({ ...draft, lines }, CTX);
  }, [draft, qty]);
  const result = useMemo(() => (snapshot ? analyze(bill, snapshot) : null), [bill, snapshot]);
  const headline = result?.headline.amount_cents ?? null;
  const total = bill.totals.total_charges_cents;

  return (
    <section aria-labelledby="home-title" className="sheet overflow-hidden">
      <div className="px-5 pt-7 sm:px-10 sm:pt-10">
        <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-12 items-start">
          <div>
            <h1 id="home-title" className="display text-display max-w-[17ch]">{t('home.title')}</h1>
            <button type="button" className="btn btn-primary w-full sm:w-auto text-lg mt-6 lg:hidden" onClick={openSample}>{t('home.open_sample')}</button>
            <p className="mt-5 text-lg max-w-[60ch]">{t('home.lede')}</p>
          </div>
          <div className="grid gap-3">
          <dl aria-label={t('home.box_label')} className="border-2 border-ink text-[0.95rem]">
            {([
              ['home.box_sample', t('home.box_sample_value')],
              ['home.box_hospital', SAMPLE_META.A.hospital_name],
              ['home.box_visit', formatDate(CTX.service_from, locale)],
              ['home.box_prices', t('home.box_prices_value', { date: MRF_DATE })],
            ] as const).map(([k, v], i) => (
              <div key={k} className={`grid grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)] gap-3 px-3 py-2 ${i > 0 ? 'border-t border-ink' : ''}`}>
                <dt className="text-graphite">{t(k)}</dt>
                <dd className="font-bold [overflow-wrap:anywhere]">{v}</dd>
              </div>
            ))}
          </dl>
          <button type="button" className="btn btn-primary w-full text-lg hidden lg:inline-flex" onClick={openSample}>{t('home.open_sample')}</button>
          </div>
        </div>

        <ul aria-label={t('home.key_label')} className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-[0.95rem] font-bold">
          <li><span className="hl hl-yellow">{t('home.key_ask')}</span></li>
          <li><span className="hl hl-green">{t('home.key_ok')}</span></li>
          <li><span className="hl hl-pink">{t('home.key_unchecked')}</span></li>
          <li className="sm:ml-auto font-normal text-graphite">{t('home.lines_caption')}</li>
        </ul>

        <LineTable bill={bill} result={result} qty={qty} setQty={setQty} />

        <div className="mt-6 mb-9 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <p className="text-[0.95rem] text-graphite max-w-[52ch] order-2 sm:order-1">{t('home.ask_total_note')}</p>
          <div className="order-1 sm:order-2 grid justify-items-start sm:justify-items-end gap-1">
            <p className="print text-[0.95rem]"><span className="text-graphite">{t('totals.total_charges_cents')}</span> <span className="ml-3">{total !== null ? formatMoney(total, locale) : '—'}</span></p>
            <p aria-live="polite" aria-atomic="true" className="flex flex-wrap items-baseline gap-x-4">
              <span className="font-bold">{t('home.ask_total')}</span>
              {headline === null ? (
                <span className="pen text-2xl">{t('home.checking')}</span>
              ) : (
                <Circled key={headline} delay={700} className="pen text-[2.6rem] sm:text-5xl leading-none">{formatMoney(headline, locale)}</Circled>
              )}
            </p>
          </div>
        </div>
      </div>

      <Stub />
    </section>
  );
}

function LineTable({ bill, result, qty, setQty }: { bill: Bill; result: AnalysisResult | null; qty: number; setQty: (n: number) => void }) {
  const t = useT();
  const { state } = useWorksheet();
  const m = (c: number | null) => (c === null ? '—' : formatMoney(c, state.locale).replace('$', ''));
  const cols = 'sm:grid-cols-[2.25rem_5.75rem_minmax(0,1fr)_2.5rem_6rem_6.5rem] lg:grid-cols-[2.5rem_6rem_minmax(0,1fr)_3rem_6.5rem_7rem_17rem]';
  return (
    <div className="mt-4">
      <div aria-hidden="true" className={`hidden sm:grid ${cols} gap-x-3 border-b-2 border-ink pb-1.5 text-[0.8rem] font-bold text-graphite`}>
        <span>{t('home.col_line')}</span><span>{t('field.code')}</span><span>{t('field.description')}</span>
        <span className="text-right">{t('field.quantity')}</span><span className="text-right">{t('field.unit_price')}</span><span className="text-right">{t('field.amount')}</span>
        <span className="hidden lg:block pl-4">{t('home.col_notes')}</span>
      </div>
      <ol aria-label={t('home.lines_label')}>
        {bill.lines.map((l, i) => {
          const mk = result ? marksFor(result, l) : null;
          const ask = mk?.arithmetic === 'ask';
          const n = i + 1;
          const product = l.unit_price_cents !== null ? Math.round(Number(l.quantity) * l.unit_price_cents) : null;
          return (
            <li key={l.id} className={`grid grid-cols-[2rem_minmax(0,1fr)_auto] ${cols} gap-x-3 gap-y-1 py-3 border-b border-rule items-baseline print`}>
              <span className="text-graphite row-span-2 sm:row-span-1">{n}</span>
              <span className="col-start-2 row-start-2 sm:col-start-auto sm:row-start-auto text-[0.9rem] whitespace-nowrap">
                {mk?.priceUnchecked
                  ? <Highlight hue="pink" delay={250 + i * 70} key={`p-${l.id}`}>{l.code ?? t('home.no_code')}</Highlight>
                  : (l.code ?? '')}
                <span className="sr-only">{mk?.priceUnchecked ? `, ${t('home.key_unchecked')}` : ''}</span>
              </span>
              <span className="col-start-2 row-start-1 sm:col-start-auto sm:row-start-auto font-sans font-bold [overflow-wrap:anywhere]">
                {mk?.question ? <Highlight delay={500} key="q">{l.description}</Highlight> : l.description}
                {mk?.question && <span className="sr-only">, {t('home.key_ask')}</span>}
              </span>
              <span className="col-start-3 row-start-2 sm:col-start-auto sm:row-start-auto text-right whitespace-nowrap">
                <span className="sm:hidden text-graphite">{t('field.quantity')} </span>
                {ask ? <Circled delay={450} key={`c-${qty}`}>{l.quantity}</Circled> : l.quantity}
              </span>
              <span className="hidden sm:block text-right">{m(l.unit_price_cents)}</span>
              <span className="col-start-3 row-start-1 sm:col-start-auto sm:row-start-auto text-right">
                {mk?.arithmetic === 'ask' && <Highlight delay={300} key={`a-${qty}`}>{m(l.amount_cents)}</Highlight>}
                {mk?.arithmetic === 'ok' && <Highlight hue="green" delay={200 + i * 70} key={`o-${l.id}-${qty}`}>{m(l.amount_cents)}</Highlight>}
                {!mk?.arithmetic && m(l.amount_cents)}
                <span className="sr-only">{ask ? `, ${t('home.key_ask')}` : mk?.arithmetic === 'ok' ? `, ${t('home.key_ok')}` : ''}</span>
              </span>
              <div className="col-span-2 col-start-2 row-start-3 sm:row-start-auto sm:col-span-5 lg:col-span-1 lg:col-start-auto lg:pl-4 font-sans">
                {l.id === DEMO_LINE && mk && (
                  <div className="pen text-[1.15rem] grid gap-1 pt-1 sm:pl-[5.25rem] lg:pl-0 lg:pt-0">
                    <span className="flex items-center gap-1"><Arrow className="hidden lg:block w-8 h-5 -ml-1" delay={900} />{l.quantity} × {m(l.unit_price_cents)} = {m(product)}</span>
                    {ask ? (
                      <>
                        <span>{t('home.note_printed', { amount: l.amount_cents })}</span>
                        <span className="font-bold"><Highlight key={`n-${qty}`} delay={1100}>{t('home.note_ask', { amount: result!.headline.amount_cents })}</Highlight></span>
                      </>
                    ) : (
                      <span className="flex items-center gap-1"><Tick className="size-5" /> {t('home.note_ok')}</span>
                    )}
                    <QtyStepper n={n} qty={qty} setQty={setQty} />
                  </div>
                )}
                {l.id !== DEMO_LINE && mk?.question && <p className="pen text-[1.05rem] pt-1 sm:pl-[5.25rem] lg:pl-0 lg:pt-0">{t('home.note_supply')}</p>}
                {l.id !== DEMO_LINE && !mk?.question && mk?.arithmetic === 'ok' && (
                  <p className="pen text-[1.05rem] hidden lg:flex items-center gap-1"><Tick className="size-5" delay={300 + i * 70} />{t('home.note_ok')}</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function QtyStepper({ n, qty, setQty }: { n: number; qty: number; setQty: (n: number) => void }) {
  const t = useT();
  const btn = 'inline-grid place-items-center size-10 rounded-[3px] border-2 border-pen bg-white cursor-pointer hover:bg-pen-soft disabled:opacity-40 disabled:cursor-not-allowed';
  return (
    <span role="group" aria-label={t('home.try')} className="mt-2 grid grid-cols-[auto_auto_auto_1fr] items-center gap-2 font-sans text-[0.95rem]">
      <span className="pen text-[1.05rem] col-span-4" aria-hidden="true">{t('home.try')}</span>
      <button type="button" className={btn} aria-label={t('home.qty_less', { n })} disabled={qty <= 1} onClick={() => setQty(qty - 1)}>
        <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true"><path className="pen-stroke" d="M4 10.5 C8 10 12 9.8 16 10" /></svg>
      </button>
      <output aria-live="polite" className="print text-xl min-w-6 text-center text-ink">{qty}</output>
      <button type="button" className={btn} aria-label={t('home.qty_more', { n })} disabled={qty >= 9} onClick={() => setQty(qty + 1)}>
        <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true"><path className="pen-stroke" d="M4 10.5 C8 10 12 9.8 16 10 M10.2 4 C10 8 9.9 12 10 16" /></svg>
      </button>
    </span>
  );
}

/** The remittance stub: the tear-off at the foot of a bill, here holding the way in instead of a payment. */
function Stub() {
  const t = useT();
  return (
    <div className="relative bg-stub">
      <div className="perforation" aria-hidden="true" />
      <div className="px-5 py-8 sm:px-10 sm:py-9 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-end lg:gap-12">
        <div>
          <h2 className="display text-[1.75rem] sm:text-[2.35rem] leading-[1.02] max-w-[24ch]">{t('home.stub_title')}</h2>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/upload#samples" className="btn btn-primary text-lg px-6">{t('home.cta_sample')}</Link>
            <Link href="/upload#document" className="btn btn-secondary text-lg px-6">{t('home.cta_document')}</Link>
          </div>
        </div>
        <div className="grid gap-2 text-[0.95rem] max-w-[52ch]">
          <p>{t('home.stub_note')}</p>
          <p className="font-bold">{t('home.privacy')}</p>
        </div>
      </div>
    </div>
  );
}
