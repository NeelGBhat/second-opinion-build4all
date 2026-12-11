import Image from 'next/image';
import { useRef, type ReactNode } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { Minus, Plus } from 'lucide-react';
import type { AnalysisResult } from '@/lib/engine/types';
import type { Bill } from '@/lib/schema/bill';
import { formatMoney } from '@/lib/i18n';
import { lineProduct, marksFor } from '@/lib/ui/marks';
import { useT, useWorksheet } from '@/lib/ui/store';
import { LineNotes } from './line-notes';
import { Status, StatusIcon } from './ui';

export const DEMO_LINE = 'L3';

/** Reveal a chapter once as it enters the viewport (opacity + 16px rise; reduced motion keeps it still). */
export function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }} transition={{ duration: 0.35, ease: [0.25, 1, 0.5, 1], delay }}>
      {children}
    </motion.div>
  );
}

/**
 * The hero scene: sample bill A lying on a lit surface, with the engine's live conclusions floating above it.
 * Layers move at different speeds on scroll to give depth; all text in it is real output for this page.
 */
export function HeroScene({ bill, result }: { bill: Bill; result: AnalysisResult | null }) {
  const t = useT();
  const { state } = useWorksheet();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const billY = useTransform(scrollYProgress, [0, 1], [0, 70]);
  const nearY = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const farY = useTransform(scrollYProgress, [0, 1], [0, -25]);
  const line = bill.lines.find((l) => l.id === DEMO_LINE)!;
  const marks = result ? marksFor(result, line) : null;
  const ok = result ? bill.lines.filter((l) => marksFor(result, l).arithmetic === 'ok').length : 0;
  const unchecked = result ? bill.lines.filter((l) => marksFor(result, l).priceUnchecked).length : 0;
  const m = (c: number | null) => (c === null ? '—' : formatMoney(c, state.locale));
  const headline = result?.headline.amount_cents ?? null;

  return (
    <figure ref={ref} className="relative mx-auto w-full max-w-[36rem] lg:max-w-none">
      <div className="relative aspect-[5/5.4] sm:aspect-[5/4.6] lg:aspect-[5/5.6] [perspective:1800px]">
        <div aria-hidden="true" className="absolute inset-[-8%] rounded-[40%] bg-[radial-gradient(closest-side,rgb(255_255_255/0.95),rgb(255_255_255/0)_72%)]" />
        <motion.div style={{ y: billY }} className="absolute left-[8%] top-[4%] w-[66%] [transform-style:preserve-3d]">
          <motion.div initial={{ opacity: 0, rotateX: 18, rotateZ: -6, y: 30 }} animate={{ opacity: 1, rotateX: 10, rotateZ: -3.5, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="relative origin-bottom rounded-[6px] bg-white shadow-[0_2px_3px_rgb(23_33_31/0.08),0_30px_50px_-20px_rgb(23_33_31/0.35),0_60px_90px_-50px_rgb(23_33_31/0.3)]">
            <Image src="/samples/A/preview.png" alt={t('upload.preview_alt', { id: 'A' })} width={1020} height={1320} preload
              sizes="(min-width: 1024px) 26rem, 60vw" className="w-full h-auto rounded-[6px]" />
            <div aria-hidden="true" className="absolute inset-0 rounded-[6px] bg-[linear-gradient(118deg,rgb(255_255_255/0.5)_0%,rgb(255_255_255/0)_38%,rgb(23_33_31/0.06)_100%)]" />
          </motion.div>
        </motion.div>

        <motion.div style={{ y: nearY }} className="absolute right-0 top-[30%] w-[64%] sm:w-[54%]">
          <motion.div initial={{ opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.3, duration: 0.45, ease: [0.25, 1, 0.5, 1] }}
            className="surface-raised !shadow-[var(--shadow-floating)] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[0.8rem] font-medium text-slate">{t('land.panel_line', { n: 3 })}</span>
              {marks?.arithmetic === 'ask' ? <Status kind="ask">{t('home.note_ask_label')}</Status> : marks?.arithmetic === 'ok' ? <Status kind="ok">{t('home.note_ok')}</Status> : null}
            </div>
            <p className="mt-2 text-[0.92rem] font-semibold leading-snug">{line.description}</p>
            <p className="mt-3 num text-[1.05rem] sm:text-[1.2rem] font-medium tracking-[-0.01em]">{line.quantity} × {m(line.unit_price_cents)} = {m(lineProduct(line))}</p>
            <p className="num text-[0.88rem] text-slate">{t('home.note_printed', { amount: line.amount_cents })}</p>
          </motion.div>
        </motion.div>

        <motion.div style={{ y: farY }} className="absolute left-0 sm:left-[2%] bottom-[2%] w-[58%] sm:w-[46%]">
          <motion.div initial={{ opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.42, duration: 0.45, ease: [0.25, 1, 0.5, 1] }}
            className="surface-raised !shadow-[var(--shadow-floating)] p-4 sm:p-5">
            <p className="text-[0.8rem] font-medium text-slate">{t('home.ask_total')}</p>
            <p key={headline ?? 'x'} className="value-change mt-1 num text-[2rem] sm:text-[2.4rem] font-medium tracking-[-0.03em] leading-none">{headline === null ? '—' : m(headline)}</p>
            <ul className="mt-3 grid gap-1 text-[0.82rem] text-slate">
              <li className="flex items-center gap-1.5"><StatusIcon kind="ok" className="size-3.5" />{t('land.panel_ok', { count: ok })}</li>
              <li className="flex items-center gap-1.5"><StatusIcon kind="unchecked" className="size-3.5" />{t('land.panel_unchecked', { count: unchecked })}</li>
            </ul>
          </motion.div>
        </motion.div>
      </div>
      <figcaption className="mt-4 text-[0.8rem] text-slate text-center lg:text-left lg:pl-[8%]">{t('land.visual_caption')}</figcaption>
    </figure>
  );
}

/** One line of the bill, taken apart and labelled in plain language. */
export function LineAnatomy({ bill }: { bill: Bill }) {
  const t = useT();
  const { state } = useWorksheet();
  const l = bill.lines.find((x) => x.id === DEMO_LINE)!;
  const m = (c: number | null) => (c === null ? '—' : formatMoney(c, state.locale).replace('$', ''));
  const parts = [
    { k: 'code', v: l.code ?? '—' },
    { k: 'qty', v: l.quantity ?? '—' },
    { k: 'price', v: m(l.unit_price_cents) },
    { k: 'amount', v: m(l.amount_cents) },
  ] as const;
  return (
    <figure className="surface-editorial grain overflow-hidden">
      <figcaption className="px-5 sm:px-7 pt-5 text-[0.85rem] font-medium text-slate">{t('land.anatomy_label')}</figcaption>
      <div className="mx-5 sm:mx-7 mt-4 rounded-[10px] border border-line bg-porcelain/70 px-4 py-3 code text-[0.9rem] sm:text-[1rem] flex flex-wrap gap-x-5 gap-y-1 items-baseline">
        <span className="text-teal font-semibold">{l.code}</span><span className="font-semibold font-sans">{l.description}</span>
        <span className="ml-auto flex gap-5"><span className="font-semibold">{l.quantity}</span><span>{m(l.unit_price_cents)}</span><span className="font-semibold">{m(l.amount_cents)}</span></span>
      </div>
      <dl className="grid sm:grid-cols-2 gap-px bg-line mt-5 border-t border-line">
        {parts.map((p) => (
          <div key={p.k} className="bg-surface px-5 sm:px-7 py-5">
            <dt className="flex items-baseline gap-3"><span className="code text-[1.1rem] font-semibold text-teal">{p.v}</span><span className="font-semibold">{t(`land.anat_${p.k}`)}</span></dt>
            <dd className="mt-1.5 text-[0.92rem] text-slate max-w-[40ch]">{t(`land.anat_${p.k}_body`)}</dd>
          </div>
        ))}
      </dl>
    </figure>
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
      <div aria-hidden="true" className={`hidden md:grid ${cols} gap-x-4 px-6 py-3 border-b border-line bg-porcelain/60 text-[0.78rem] font-medium text-slate`}>
        <span>#</span><span>{t('field.description')}</span><span className="text-right">{t('field.quantity')}</span>
        <span className="text-right">{t('field.unit_price')}</span><span className="text-right">{t('field.amount')}</span><span>{t('land.demo_status')}</span>
      </div>
      <ol aria-label={t('home.lines_label')}>
        {bill.lines.map((l, i) => {
          const mk = result ? marksFor(result, l) : null;
          const n = i + 1;
          const demo = l.id === DEMO_LINE;
          const tint = demo ? (mk?.arithmetic === 'ok' ? 'bg-emerald-soft/40' : 'bg-amber-soft/40') : '';
          return (
            <li key={l.id} className={`grid grid-cols-[1.5rem_minmax(0,1fr)_auto] ${cols} gap-x-4 gap-y-2 px-4 sm:px-6 py-4 border-b border-line last:border-b-0 items-start transition-colors duration-300 ${tint}`}>
              <span className="num text-slate text-[0.9rem] pt-0.5">{n}</span>
              <div className="min-w-0">
                <p className="font-medium text-[0.95rem] leading-snug [overflow-wrap:anywhere]">{l.description}</p>
                <p className="code text-[0.8rem] text-slate mt-0.5">{l.code ?? t('home.no_code')}<span className="md:hidden"> · {t('field.quantity')} {l.quantity} × {m(l.unit_price_cents)}</span></p>
              </div>
              <p className="num text-right text-[0.95rem] md:pt-0.5">
                <span className="md:hidden font-medium">{m(l.amount_cents)}</span>
                <span className="hidden md:inline">{demo ? <span key={qty} className="value-change inline-block font-semibold text-teal">{l.quantity}</span> : l.quantity}</span>
              </p>
              <p className="hidden md:block num text-right text-[0.95rem] pt-0.5">{m(l.unit_price_cents)}</p>
              <p className="hidden md:block num text-right text-[0.95rem] font-medium pt-0.5">{m(l.amount_cents)}</p>
              <div className="col-start-2 col-span-2 md:col-start-auto md:col-span-1">
                {mk ? <LineNotes line={l} marks={mk} redraw={`${l.id}-${l.quantity}`}>{demo && <QtyStepper n={n} qty={qty} setQty={setQty} />}</LineNotes>
                  : <span className="text-[0.85rem] text-slate">{t('home.checking')}</span>}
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
  const btn = 'grid place-items-center size-11 rounded-[10px] border border-line-strong bg-surface text-charcoal cursor-pointer transition-[background-color,border-color,color,transform] duration-150 hover:border-teal hover:text-teal active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed';
  return (
    <span role="group" aria-label={t('home.try')} className="mt-2 grid gap-2">
      <span className="text-[0.82rem] font-medium text-teal" aria-hidden="true">{t('home.try')}</span>
      <span className="inline-flex items-center gap-2">
        <button type="button" className={btn} aria-label={t('home.qty_less', { n })} disabled={qty <= 1} onClick={() => setQty(qty - 1)}><Minus className="size-4" aria-hidden="true" /></button>
        <output aria-live="polite" className="num text-[1.25rem] font-medium min-w-8 text-center">{qty}</output>
        <button type="button" className={btn} aria-label={t('home.qty_more', { n })} disabled={qty >= 9} onClick={() => setQty(qty + 1)}><Plus className="size-4" aria-hidden="true" /></button>
      </span>
    </span>
  );
}
