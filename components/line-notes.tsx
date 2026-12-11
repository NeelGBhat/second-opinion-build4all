'use client';
import type { ReactNode } from 'react';
import type { BillLine } from '@/lib/schema/bill';
import { formatMoney } from '@/lib/i18n';
import { lineProduct, type LineMarks } from '@/lib/ui/marks';
import { useT, useWorksheet } from '@/lib/ui/store';
import { Status, StatusIcon } from './ui';

/**
 * What the engine concluded about one line, as status labels (word + icon, never colour alone).
 * `redraw` changes with the line's numbers so the labels re-enter when an edit changes the outcome.
 */
export function LineNotes({ line, marks, redraw, children }: { line: BillLine; marks: LineMarks; redraw: string; children?: ReactNode }) {
  const t = useT();
  const { state } = useWorksheet();
  const m = (c: number | null) => (c === null ? '—' : formatMoney(c, state.locale));
  const ask = marks.arithmetic === 'ask';
  return (
    <div key={redraw} className="grid gap-1.5 justify-items-start value-change">
      {ask && (
        <>
          <Status kind="ask">{marks.askCents !== null ? t('home.note_ask', { amount: marks.askCents }) : t('home.note_ask_label')}</Status>
          <p className="num text-[0.85rem] text-slate leading-snug">
            {line.quantity} × {m(line.unit_price_cents)} = <span className="text-charcoal font-medium">{m(lineProduct(line))}</span>
            <span className="block">{t('home.note_printed', { amount: line.amount_cents })}</span>
          </p>
        </>
      )}
      {marks.arithmetic === 'ok' && <Status kind="ok">{t('home.note_ok')}</Status>}
      {marks.question && <Status kind="ask" className="!whitespace-normal">{t('home.note_supply')}</Status>}
      {marks.priceUnchecked && (
        <span className="inline-flex items-center gap-1.5 text-[0.82rem] text-slate"><StatusIcon kind="unchecked" className="size-3.5" />{t('home.note_no_price')}</span>
      )}
      {children}
    </div>
  );
}
