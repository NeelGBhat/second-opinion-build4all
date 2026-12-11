'use client';
import type { ReactNode } from 'react';
import type { BillLine } from '@/lib/schema/bill';
import { formatMoney } from '@/lib/i18n';
import { lineProduct, type LineMarks } from '@/lib/ui/marks';
import { useT, useWorksheet } from '@/lib/ui/store';
import { Circled, Highlight, Tick } from './marks';

/**
 * The margin notes beside one bill line, in the patient's pen. Every colour comes with its word.
 * `redraw` changes when the line changes so the marks draw again (the signature moment).
 */
export function LineNotes({ line, marks, redraw, children, okOnWide = false }: { line: BillLine; marks: LineMarks; redraw: string; children?: ReactNode; okOnWide?: boolean }) {
  const t = useT();
  const { state } = useWorksheet();
  const m = (c: number | null) => (c === null ? '—' : formatMoney(c, state.locale));
  const ask = marks.arithmetic === 'ask';
  return (
    <div className="pen text-[1.05rem] grid gap-0.5 justify-items-start">
      {ask && (
        <>
          <span className="text-[1.15rem]">{line.quantity} × {m(line.unit_price_cents)} = {m(lineProduct(line))}</span>
          <span className="text-[1.15rem]">{t('home.note_printed', { amount: line.amount_cents })}</span>
          {marks.askCents !== null && (
            <span className="text-[1.15rem] font-bold mt-1">
              <Highlight key={`h-${redraw}`} delay={350}>{t('home.note_ask_label')}</Highlight>{' '}
              <Circled key={`c-${redraw}`} delay={600}>{m(marks.askCents)}</Circled>
            </span>
          )}
        </>
      )}
      {marks.arithmetic === 'ok' && (
        <span className={`items-center gap-1 ${okOnWide ? 'hidden lg:flex' : 'flex'}`}><Tick key={`t-${redraw}`} className="size-5" />{t('home.note_ok')}</span>
      )}
      {marks.question && <span>{t('home.note_supply')}</span>}
      {marks.priceUnchecked && <span><Highlight hue="pink" key="pk">{t('home.note_no_price')}</Highlight></span>}
      {children}
    </div>
  );
}
