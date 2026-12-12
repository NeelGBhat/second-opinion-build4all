import Image from 'next/image';
import { useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import type { AnalysisResult } from '@/lib/engine/types';
import type { Bill } from '@/lib/schema/bill';
import { formatMoney } from '@/lib/i18n';
import { lineProduct, marksFor } from '@/lib/ui/marks';
import { useT, useWorksheet } from '@/lib/ui/store';
import { LineNotes } from './line-notes';
import { Status, StatusIcon } from './ui';

export const DEMO_LINE = 'L3';

/* Where line 3 sits on public/samples/A/preview.png (1020 × 1320), as fractions of the image. */
const ROW3 = { top: '29.6%', height: '3.1%', left: '6.4%', width: '87.6%' };

/**
 * The hero: sample bill A with the engine's live conclusions beside it. One entrance only: the bill settles,
 * a reading line passes over the table, line 3 is marked, and the two conclusions appear. Then it holds still.
 * All text in it is real output for this page.
 */
export function HeroScene({ bill, result }: { bill: Bill; result: AnalysisResult | null }) {
  const t = useT();
  const { state } = useWorksheet();
  const line = bill.lines.find((l) => l.id === DEMO_LINE)!;
  const marks = result ? marksFor(result, line) : null;
  const ok = result ? bill.lines.filter((l) => marksFor(result, l).arithmetic === 'ok').length : 0;
  const unchecked = result ? bill.lines.filter((l) => marksFor(result, l).priceUnchecked).length : 0;
  const m = (c: number | null) => (c === null ? '—' : formatMoney(c, state.locale));
  const headline = result?.headline.amount_cents ?? null;
  const ask = marks?.arithmetic === 'ask';

  return (
    <figure className="relative mx-auto w-full max-w-[36rem] lg:max-w-none">
      <div className="relative aspect-[5/6.6] min-[480px]:aspect-[5/5.4] sm:aspect-[5/4.6] lg:aspect-[5/5.6]">
        <div className="rise absolute left-[6%] top-[3%] w-[66%] rotate-[-2deg]">
          <div className="relative rounded-[4px] bg-white ring-1 ring-charcoal/10 shadow-[0_1px_2px_rgb(23_33_31/0.06),0_24px_48px_-24px_rgb(23_33_31/0.35)]">
            <Image src="/samples/A/preview.png" alt={t('upload.preview_alt', { id: 'A' })} width={1020} height={1320} preload
              sizes="(min-width: 1024px) 26rem, 60vw" className="w-full h-auto rounded-[4px]" />
            <span aria-hidden="true" className={`hl ${ask ? 'hl-ask' : 'hl-ok'}`} style={ROW3} />
            <span aria-hidden="true" className="scan-line" />
          </div>
        </div>

        <div className="pop-late absolute right-0 top-[24%] sm:top-[30%] w-[70%] sm:w-[54%] surface-raised !shadow-[var(--shadow-floating)] p-4 sm:p-5" style={{ ['--delay' as string]: '2.05s' }}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[0.82rem] font-semibold text-slate">{t('land.panel_line', { n: 3 })}</span>
            {ask ? <Status kind="ask">{t('home.note_ask_label')}</Status> : marks?.arithmetic === 'ok' ? <Status kind="ok">{t('home.note_ok')}</Status> : null}
          </div>
          <p className="mt-2 text-[0.92rem] font-semibold leading-snug">{line.description}</p>
          <p className="mt-3 num text-[1.05rem] sm:text-[1.2rem] font-bold tracking-[-0.01em]">
            {line.quantity} × {m(line.unit_price_cents)} = <span className={ask ? 'text-amber' : 'text-emerald'}>{m(lineProduct(line))}</span>
          </p>
          <p className="num text-[0.88rem] text-slate">{t('home.note_printed', { amount: line.amount_cents })}</p>
        </div>

        <div className="pop-late absolute left-0 sm:left-[2%] bottom-[2%] w-[60%] sm:w-[46%] surface-raised !shadow-[var(--shadow-floating)] p-4 sm:p-5" style={{ ['--delay' as string]: '2.25s' }}>
          <p className="text-[0.82rem] font-semibold text-slate">{t('home.ask_total')}</p>
          <p className={`mt-1.5 num text-[2rem] sm:text-[2.4rem] font-bold tracking-[-0.03em] leading-none ${headline ? 'text-charcoal' : 'text-emerald'}`}>
            {headline === null ? '—' : <span key={headline} className="value-change inline-block">{m(headline)}</span>}
          </p>
          <ul className="mt-3 grid gap-1 text-[0.84rem] text-slate">
            <li className="flex items-center gap-1.5"><StatusIcon kind="ok" className="size-3.5" />{t('land.panel_ok', { count: ok })}</li>
            <li className="flex items-center gap-1.5"><StatusIcon kind="unchecked" className="size-3.5" />{t('land.panel_unchecked', { count: unchecked })}</li>
          </ul>
        </div>
      </div>
      <figcaption className="mt-4 text-[0.82rem] text-slate text-center lg:text-left lg:pl-[6%]">{t('land.visual_caption')}</figcaption>
    </figure>
  );
}

type Part = 'code' | 'qty' | 'price' | 'amount';

/**
 * One line of the bill, taken apart and labelled in plain language. Pointing at a label lights the matching
 * piece of the printed line and the other way round, so the explanation and the thing explained stay joined.
 */
export function LineAnatomy({ bill }: { bill: Bill }) {
  const t = useT();
  const { state } = useWorksheet();
  const [on, setOn] = useState<Part | null>(null);
  const l = bill.lines.find((x) => x.id === DEMO_LINE)!;
  const m = (c: number | null) => (c === null ? '—' : formatMoney(c, state.locale).replace('$', ''));
  const parts: { k: Part; v: string }[] = [
    { k: 'code', v: l.code ?? '—' },
    { k: 'qty', v: l.quantity ?? '—' },
    { k: 'price', v: m(l.unit_price_cents) },
    { k: 'amount', v: m(l.amount_cents) },
  ];
  const tok = (k: Part, v: string, cls = '') => (
    <span onPointerEnter={() => setOn(k)}
      className={`rounded-[5px] px-1 -mx-1 transition-[background-color,color,box-shadow] duration-200 ${on === k ? 'bg-amber-soft text-charcoal shadow-[0_0_0_1px_rgb(150_98_26/0.35)]' : ''} ${cls}`}>{v}</span>
  );
  return (
    <figure className="surface-editorial overflow-hidden" onPointerLeave={() => setOn(null)}>
      <figcaption className="px-5 sm:px-7 pt-5 text-[0.88rem] font-semibold text-slate">{t('land.anatomy_label')}</figcaption>
      <div className="mx-5 sm:mx-7 mt-4 rounded-[10px] border border-line bg-porcelain px-4 py-3 num text-[0.95rem] sm:text-[1.02rem] flex flex-wrap gap-x-5 gap-y-1 items-baseline">
        {tok('code', l.code ?? '—', 'code text-teal')}<span className="font-semibold">{l.description}</span>
        <span className="ml-auto flex gap-5">{tok('qty', l.quantity ?? '—', 'font-semibold')}{tok('price', m(l.unit_price_cents))}{tok('amount', m(l.amount_cents), 'font-bold')}</span>
      </div>
      <dl className="grid sm:grid-cols-2 gap-px bg-line mt-5 border-t border-line">
        {parts.map((p) => (
          <div key={p.k} onPointerEnter={() => setOn(p.k)}
            className={`px-5 sm:px-7 py-5 transition-colors duration-200 ${on === p.k ? 'bg-amber-soft/60' : 'bg-surface'}`}>
            <dt className="flex items-baseline gap-3"><span className={`${p.k === 'code' ? 'code' : 'num font-bold'} text-[1.15rem] text-teal-deep`}>{p.v}</span><span className="font-semibold">{t(`land.anat_${p.k}`)}</span></dt>
            <dd className="mt-1.5 text-[0.94rem] text-slate max-w-[40ch]">{t(`land.anat_${p.k}_body`)}</dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}

/** The four steps. It is a real sequence, so the numbers carry meaning. */
export function StepsTrack() {
  const t = useT();
  return (
    <ol className="relative mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
      <span aria-hidden="true" className="hidden lg:block absolute left-5 right-[calc(25%-1.25rem)] top-5 h-px bg-line-strong" />
      {([1, 2, 3, 4] as const).map((n) => (
        <li key={n} className="relative grid gap-3 content-start">
          <span aria-hidden="true" className="relative grid place-items-center size-10 rounded-full num font-bold bg-teal text-white ring-[6px] ring-surface">{n}</span>
          <h3 className="text-card font-semibold">{t(`land.step_${n}`)}</h3>
          <p className="text-[0.96rem] text-slate max-w-[34ch]">{t(`home.how_${n}`)}</p>
        </li>
      ))}
    </ol>
  );
}

/** The live check: every line of sample A with the engine's status, and a quantity stepper on line 3. */
export function LiveTable({ bill, result, qty, setQty }: { bill: Bill; result: AnalysisResult | null; qty: number; setQty: (n: number) => void }) {
  const t = useT();
  const { state } = useWorksheet();
  const m = (c: number | null) => (c === null ? '—' : formatMoney(c, state.locale));
  const cols = 'md:grid-cols-[2rem_minmax(0,1fr)_4.5rem_6.5rem_7rem_minmax(12rem,15rem)]';
  return (
    <div className="surface-editorial overflow-hidden">
      <div aria-hidden="true" className={`hidden md:grid ${cols} gap-x-4 px-6 py-3 border-b border-line bg-porcelain/60 text-[0.8rem] font-semibold text-slate`}>
        <span>#</span><span>{t('field.description')}</span><span className="text-right">{t('field.quantity')}</span>
        <span className="text-right">{t('field.unit_price')}</span><span className="text-right">{t('field.amount')}</span><span>{t('land.demo_status')}</span>
      </div>
      <ol aria-label={t('home.lines_label')}>
        {bill.lines.map((l, i) => {
          const mk = result ? marksFor(result, l) : null;
          const n = i + 1;
          const demo = l.id === DEMO_LINE;
          const tint = demo ? (mk?.arithmetic === 'ok' ? 'bg-emerald-soft/50' : 'bg-amber-soft/50') : 'hover:bg-porcelain/70';
          return (
            <li key={l.id} className={`relative grid grid-cols-[1.5rem_minmax(0,1fr)_auto] ${cols} gap-x-4 gap-y-2 px-4 sm:px-6 py-4 border-b border-line last:border-b-0 items-start transition-colors duration-300 ${tint}`}>
              {demo && <span aria-hidden="true" className={`absolute left-0 top-0 bottom-0 w-[3px] transition-colors duration-300 ${mk?.arithmetic === 'ok' ? 'bg-emerald' : 'bg-amber'}`} />}
              <span className="num text-slate text-[0.9rem] pt-0.5">{n}</span>
              <div className="min-w-0">
                <p className="font-semibold text-[0.96rem] leading-snug [overflow-wrap:anywhere]">{l.description}</p>
                <p className="code text-[0.82rem] text-slate mt-0.5">{l.code ?? t('home.no_code')}<span className="md:hidden">, {t('field.quantity')} {l.quantity} × {m(l.unit_price_cents)}</span></p>
              </div>
              <p className="num text-right text-[0.96rem] md:pt-0.5">
                <span className="md:hidden font-semibold">{m(l.amount_cents)}</span>
                <span className="hidden md:inline">{demo ? <span key={qty} className="value-change inline-block font-bold text-teal">{l.quantity}</span> : l.quantity}</span>
              </p>
              <p className="hidden md:block num text-right text-[0.96rem] pt-0.5">{m(l.unit_price_cents)}</p>
              <p className="hidden md:block num text-right text-[0.96rem] font-semibold pt-0.5">{m(l.amount_cents)}</p>
              <div className="col-start-2 col-span-2 md:col-start-auto md:col-span-1">
                {mk ? <LineNotes line={l} marks={mk} redraw={`${l.id}-${l.quantity}`}>{demo && <QtyStepper n={n} qty={qty} setQty={setQty} />}</LineNotes>
                  : <span className="text-[0.86rem] text-slate">{t('home.checking')}</span>}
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
  const btn = 'btn btn-secondary !min-h-11 !size-11 !p-0';
  return (
    <span role="group" aria-label={t('home.try')} className="mt-2 grid gap-2">
      <span className="text-[0.84rem] font-semibold text-teal" aria-hidden="true">{t('home.try')}</span>
      <span className="inline-flex items-center gap-2">
        <button type="button" className={btn} aria-label={t('home.qty_less', { n })} disabled={qty <= 1} onClick={() => setQty(qty - 1)}><Minus className="size-4" aria-hidden="true" /></button>
        <output aria-live="polite" className="num text-[1.3rem] font-bold min-w-8 text-center"><span key={qty} className="value-change inline-block">{qty}</span></output>
        <button type="button" className={btn} aria-label={t('home.qty_more', { n })} disabled={qty >= 9} onClick={() => setQty(qty + 1)}><Plus className="size-4" aria-hidden="true" /></button>
      </span>
    </span>
  );
}

/**
 * The evaluation as what it is: one square per synthetic test bill, filled when the engine produced exactly
 * the expected questions. Hovering a square names the case. Counts come from reports/eval/latest.json.
 */
export function EvalGrid({ rows, label }: { rows: { id: string; title: string; pass: boolean }[]; label: string }) {
  return (
    <ul aria-label={label} className="grid grid-cols-[repeat(12,minmax(0,1fr))] sm:grid-cols-[repeat(16,minmax(0,1fr))] gap-1.5 max-w-[34rem]">
      {rows.map((r) => {
        const I = r.pass ? Check : X;
        return (
          <li key={r.id} title={`${r.id}: ${r.title}`}
            className={`aspect-square rounded-[3px] grid place-items-center text-white ${r.pass ? 'bg-emerald' : 'bg-clinical'}`}>
            <I aria-hidden="true" className="size-[62%]" strokeWidth={3.2} />
            <span className="sr-only">{r.id} {r.title}</span>
          </li>
        );
      })}
    </ul>
  );
}
