'use client';
import type { BillLine, LineKind } from '@/lib/schema/bill';
import { suggestUnit } from '@/lib/confirm/suggest';
import { useT, useWorksheet } from '@/lib/ui/store';
import { Lightbulb, X } from 'lucide-react';
import { DateInput, MoneyInput, QtyInput, TextInput } from './fields';

const KINDS: LineKind[] = ['charge', 'credit', 'adjustment', 'payment'];
/** Desktop row: # · date · code · description · qty · unit · unit price · amount · kind · remove */
export const LINE_GRID = 'xl:grid-cols-[1.75rem_8.75rem_5rem_minmax(9rem,1fr)_4rem_5.75rem_6.5rem_6.75rem_6.75rem_2.5rem]';

export function LineHeader() {
  const t = useT();
  const cols = ['#', t('field.date'), t('field.code'), t('field.description'), t('field.quantity'), t('confirm.unit_short'), t('field.unit_price'), t('field.amount'), t('confirm.kind'), ''];
  return (
    <div aria-hidden="true" className={`hidden xl:grid ${LINE_GRID} gap-2 px-4 py-2.5 text-[0.78rem] font-medium text-slate border-b border-line bg-porcelain/60`}>
      {cols.map((c, i) => <span key={i} className={i >= 4 && i <= 7 ? 'text-right' : ''}>{c}</span>)}
    </div>
  );
}

export function LineEditor({ line, index }: { line: BillLine; index: number }) {
  const t = useT();
  const { dispatch } = useWorksheet();
  const set = (patch: Partial<BillLine>) => dispatch({ type: 'line', id: line.id, patch });
  const n = index + 1;
  const sug = line.code && !line.unit ? suggestUnit(line.description) : null;
  const edited = line.provenance.edited.length > 0;
  const ed = (k: string) => line.provenance.edited.includes(k);
  const hide = 'lg' as const;
  return (
    <li data-line={line.id} className="py-4 xl:py-2.5 px-4">
      <fieldset>
        <legend className="xl:sr-only font-semibold mb-3">{t('confirm.line_legend', { n, description: line.description || t('confirm.untitled') })}</legend>
        <div className={`grid grid-cols-2 gap-x-3 gap-y-2 xl:items-start ${LINE_GRID}`}>
          <span className="hidden xl:block num text-slate pt-2.5 text-[0.9rem]" aria-hidden="true">{n}{edited ? <span title={t('confirm.edited')} className="text-teal">•</span> : null}</span>
          <DateInput label={t('field.date')} hideLabelFrom={hide} value={line.service_date} onCommit={(v) => set({ service_date: v })} />
          <TextInput label={t('field.code')} hideLabelFrom={hide} value={line.code} maxLength={8} onCommit={(v) => set({ code: v ? v.toUpperCase().trim() : null })} />
          <TextInput className="col-span-2 xl:col-span-1" label={t('field.description')} hideLabelFrom={hide} value={line.description} onCommit={(v) => set({ description: v ?? '' })} />
          <QtyInput label={t('field.quantity')} hideLabelFrom={hide} value={line.quantity} invalidText={t('confirm.invalid_qty')} testId={`qty-${line.id}`} edited={ed('quantity')} onCommit={(v) => set({ quantity: v })} />
          <TextInput label={t('confirm.unit_long')} hideLabelFrom={hide} value={line.unit} maxLength={20} testId={`unit-${line.id}`} onCommit={(v) => set({ unit: v ? v.toUpperCase() : null })} />
          <MoneyInput label={t('field.unit_price')} hideLabelFrom={hide} value={line.unit_price_cents} invalidText={t('confirm.invalid_money')} testId={`price-${line.id}`} edited={ed('unit_price_cents')} onCommit={(v) => set({ unit_price_cents: v })} />
          <MoneyInput label={t('field.amount')} hideLabelFrom={hide} value={line.amount_cents} invalidText={t('confirm.invalid_money')} testId={`amount-${line.id}`} edited={ed('amount_cents')} onCommit={(v) => set({ amount_cents: v })} />
          <div>
            <label className="block text-[0.8rem] font-medium text-slate mb-1.5 xl:sr-only" htmlFor={`kind-${line.id}`}>{t('confirm.kind')}</label>
            <select id={`kind-${line.id}`} className="field" value={line.kind} onChange={(e) => set({ kind: e.target.value as LineKind })}>
              {KINDS.map((k) => <option key={k} value={k}>{t(`kind.${k}`)}</option>)}
            </select>
          </div>
          <div className="flex items-end xl:items-start xl:pt-0.5">
            <button type="button" className="btn btn-tertiary btn-sm !text-slate hover:!text-clinical hover:!bg-clinical-soft" aria-label={t('confirm.remove_line', { n })} onClick={() => dispatch({ type: 'removeLine', id: line.id })}>
              <X aria-hidden="true" /><span className="xl:hidden">{t('confirm.remove')}</span>
            </button>
          </div>
        </div>
        {(sug || line.modifiers_visible || line.modifiers.length > 0) && (
          <div className="mt-2 xl:pl-10 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.88rem]">
            {sug && (
              <p className="flex flex-wrap items-center gap-2 rounded-[10px] bg-amber-soft/60 pl-3 pr-1 py-1">
                <Lightbulb aria-hidden="true" className="size-4 text-amber" />
                <span>{t('confirm.unit_suggestion', { unit: sug.unit, text: sug.matched })}</span>
                <button type="button" className="btn btn-tertiary btn-sm" onClick={() => set({ unit: sug.unit })}>{t('confirm.use_unit', { unit: sug.unit, n })}</button>
              </p>
            )}
            {(line.modifiers_visible || line.modifiers.length > 0) && (
              <span className="text-slate">{t('confirm.modifiers')}: <span className="num">{line.modifiers.join(', ') || t('confirm.none')}</span></span>
            )}
          </div>
        )}
      </fieldset>
    </li>
  );
}
