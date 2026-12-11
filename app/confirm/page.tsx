'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useT, useWorksheet, type Context } from '@/lib/ui/store';
import { SAMPLE_META } from '@/lib/samples';
import { Choice, DateInput, MoneyInput } from '@/components/fields';
import { LineEditor, LineHeader } from '@/components/line-editor';
import { EmptyState } from '@/components/empty';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { SummaryMark } from '@/components/marks';

export default function ConfirmPage() {
  const t = useT();
  const router = useRouter();
  const { state, dispatch } = useWorksheet();
  const [confirmReset, setConfirmReset] = useState(false);
  if (!state.bill || !state.source) return <EmptyState />;
  const { bill, source, context } = state;
  const setCtx = (patch: Partial<Context>) => dispatch({ type: 'context', patch });
  const fromDoc = source.kind === 'sample' ? t('confirm.from_document') : undefined;
  const editedCount = bill.lines.reduce((n, l) => n + l.provenance.edited.length, 0);

  const preview = source.kind === 'sample' ? (
    <figure className="grid gap-2">
      <a href={SAMPLE_META[source.id].pdf} target="_blank" rel="noopener" className="block border border-rule bg-white" aria-label={t('confirm.open_pdf')}>
        <Image src={SAMPLE_META[source.id].png} alt={t('upload.preview_alt', { id: source.id })} width={1020} height={1320} className="w-full h-auto" sizes="(min-width: 1280px) 22rem, 100vw" priority />
      </a>
      <figcaption className="text-sm text-graphite">{t('confirm.preview_caption')}</figcaption>
    </figure>
  ) : null;

  return (
    <div className="sheet px-5 py-8 sm:px-10 sm:py-10">
      <h1 className="display text-title">{t('confirm.title')}</h1>
      <p className="mt-3 max-w-[66ch] text-lg">{t('confirm.lede')}</p>
      <SourceNote />

      <div className={`mt-8 grid gap-10 ${preview ? 'xl:grid-cols-[20rem_minmax(0,1fr)] xl:gap-14' : ''}`}>
        {preview && (
          <aside aria-label={t('confirm.document')} className="hidden xl:block">
            <div className="sticky top-4">{preview}</div>
          </aside>
        )}
        <div className="min-w-0">
          {preview && (
            <details className="xl:hidden mb-6 border-2 border-ink p-3 rounded-[3px]">
              <summary className="cursor-pointer font-bold"><SummaryMark />{t('confirm.show_document')}</summary>
              <div className="mt-3 max-w-md">{preview}</div>
            </details>
          )}

          <section aria-labelledby="ctx-h" className="grid gap-6 max-w-[72ch]">
            <h2 id="ctx-h" className="display text-[1.6rem] leading-tight">{t('confirm.context_title')}</h2>
            <Choice legend={t('ctx.hospital')} name="facility" hint={fromDoc}
              value={context.reference_facility_id ?? 'none'} onChange={(v) => setCtx({ reference_facility_id: v === 'none' ? null : v })}
              options={[{ value: 'wthd-fremont', label: t('ctx.hospital_wthd') }, { value: 'none', label: t('ctx.hospital_other') }]} />
            <Choice legend={t('ctx.setting')} name="setting" hint={fromDoc} value={context.setting} onChange={(v) => setCtx({ setting: v })}
              options={[{ value: 'outpatient', label: t('ctx.outpatient') }, { value: 'inpatient', label: t('ctx.inpatient') }, { value: 'unknown', label: t('ctx.not_sure') }]} />
            <Choice legend={t('ctx.component')} name="component" hint={fromDoc} value={context.component} onChange={(v) => setCtx({ component: v })}
              options={[{ value: 'facility', label: t('ctx.facility') }, { value: 'professional', label: t('ctx.professional') }, { value: 'unknown', label: t('ctx.not_sure') }]} />
            <div className="grid gap-2">
              <Choice legend={t('ctx.payer')} name="payer" hint={fromDoc} value={context.payer}
                onChange={(v) => setCtx({ payer: v, self_pay_confirmed: v === 'self_pay' ? context.self_pay_confirmed : false })}
                options={[{ value: 'self_pay', label: t('ctx.self_pay') }, { value: 'insured', label: t('ctx.insured') }, { value: 'unknown', label: t('ctx.not_sure') }]} />
              {context.payer === 'self_pay' && (
                <div className={`border-2 p-3 rounded-[3px] ${context.self_pay_confirmed ? 'border-ink bg-hl-yellow/45' : 'border-rule-strong bg-white'}`}>
                  <CheckboxInput label={t('ctx.self_pay_confirm')} value={context.self_pay_confirmed} onChange={(checked) => setCtx({ self_pay_confirmed: checked })} />
                </div>
              )}
            </div>
            <Choice legend={t('ctx.completeness')} name="completeness" hint={fromDoc} value={context.completeness} onChange={(v) => setCtx({ completeness: v })}
              options={[{ value: 'complete', label: t('ctx.complete') }, { value: 'partial', label: t('ctx.partial') }, { value: 'unknown', label: t('ctx.not_sure') }]} />
            <fieldset className="grid gap-2">
              <legend className="font-semibold mb-1">{t('ctx.visit')}</legend>
              <div className="grid grid-cols-2 gap-3 max-w-md">
                <DateInput label={t('ctx.from')} value={context.service_from} onCommit={(v) => setCtx({ service_from: v })} />
                <DateInput label={t('ctx.to')} value={context.service_to} onCommit={(v) => setCtx({ service_to: v })} />
              </div>
            </fieldset>
          </section>
        </div>
      </div>

          <section aria-labelledby="lines-h" className="mt-14">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="lines-h" className="display text-[1.6rem] leading-tight">{t('confirm.lines_title', { count: bill.lines.length })}</h2>
              <p className="text-sm text-graphite" aria-live="polite">{editedCount > 0 ? t('confirm.edits_count', { count: editedCount }) : t('confirm.no_edits')}</p>
            </div>
            <p className="mt-1 text-sm text-graphite max-w-[70ch]">{t('confirm.lines_note')}</p>
            <div className="mt-4">
              <LineHeader />
              <ol className="list-none">{bill.lines.map((l, i) => <LineEditor key={l.id} line={l} index={i} />)}</ol>
            </div>
            <button type="button" className="btn btn-quiet mt-2" onClick={() => dispatch({ type: 'addLine' })}>{t('confirm.add_line')}</button>
          </section>

          <section aria-labelledby="totals-h" className="mt-10 max-w-xl">
            <h2 id="totals-h" className="display text-[1.6rem] leading-tight">{t('confirm.totals_title')}</h2>
            <p className="mt-1 text-sm text-graphite">{t('confirm.totals_note')}</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {(['total_charges_cents', 'adjustments_cents', 'payments_cents', 'balance_due_cents'] as const).map((k) => (
                <MoneyInput key={k} label={t(`totals.${k}`)} value={bill.totals[k]} invalidText={t('confirm.invalid_money')} testId={`total-${k}`}
                  onCommit={(v) => dispatch({ type: 'totals', patch: { [k]: v } })} />
              ))}
            </div>
          </section>

          <div className="mt-12 flex flex-wrap items-center gap-3 border-t border-ink pt-6">
            <button type="button" className="btn btn-primary" onClick={() => { dispatch({ type: 'checked' }); router.push('/results'); }}>{t('confirm.run')}</button>
            {source.kind !== 'manual' && !confirmReset && <button type="button" className="btn btn-quiet" onClick={() => setConfirmReset(true)}>{t('confirm.reset')}</button>}
            {confirmReset && (
              <span role="group" aria-label={t('confirm.reset')} className="flex flex-wrap items-center gap-2">
                <span>{t('confirm.reset_q')}</span>
                <button type="button" className="btn btn-secondary" onClick={() => { dispatch({ type: 'reset' }); setConfirmReset(false); }}>{t('confirm.reset_yes')}</button>
                <button type="button" className="btn btn-quiet" onClick={() => setConfirmReset(false)}>{t('confirm.reset_no')}</button>
              </span>
            )}
            <Link href="/upload" className="btn btn-quiet ml-auto">{t('confirm.start_over')}</Link>
          </div>
    </div>
  );
}

function SourceNote() {
  const t = useT();
  const { state } = useWorksheet();
  const s = state.source!;
  const body = s.kind === 'sample' ? t('source.sample', { id: s.id })
    : s.kind === 'upload' ? t(s.method === 'ocr' ? 'source.upload_ocr' : 'source.upload_text', { name: s.fileName, pages: s.pages, count: s.warnings })
    : t('source.manual');
  return (
    <div className="mt-5 max-w-[72ch] border-2 border-ink px-4 py-3">
      <p>{body}</p>
      {s.kind === 'sample' && <p className="mt-1 text-sm text-graphite">{t('source.sample_hospital')}</p>}
    </div>
  );
}
