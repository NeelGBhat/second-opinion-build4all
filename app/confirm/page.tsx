'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Check, FileCheck2, Plus, RotateCcw } from 'lucide-react';
import { useT, useWorksheet, type Context } from '@/lib/ui/store';
import { SAMPLE_META } from '@/lib/samples';
import { Choice, DateInput, MoneyInput } from '@/components/fields';
import { LineEditor, LineHeader } from '@/components/line-editor';
import { EmptyState } from '@/components/empty';
import { DisclosureSummary, PageHeader, SectionTitle, WRAP } from '@/components/ui';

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
    <figure className="grid gap-3">
      <a href={SAMPLE_META[source.id].pdf} target="_blank" rel="noopener" className="block rounded-[8px] overflow-hidden border border-line bg-white shadow-[var(--shadow-raised)] transition-shadow duration-200 hover:shadow-[var(--shadow-floating)]" aria-label={t('confirm.open_pdf')}>
        <Image src={SAMPLE_META[source.id].png} alt={t('upload.preview_alt', { id: source.id })} width={1020} height={1320} className="w-full h-auto" sizes="(min-width: 1280px) 20rem, 100vw" preload />
      </a>
      <figcaption className="text-[0.82rem] text-slate">{t('confirm.preview_caption')}</figcaption>
    </figure>
  ) : null;

  return (
    <div className={WRAP}>
      <PageHeader step={t('app.step', { n: 2 })} title={t('confirm.title')} lede={t('confirm.lede')} />
      <SourceNote />

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-12">
        <div className={`grid grid-cols-[minmax(0,1fr)] gap-10 ${preview ? 'lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_21rem] lg:gap-12' : ''} items-start`}>
          {preview && (
            <details className="lg:hidden surface px-4 py-1">
              <DisclosureSummary className="font-semibold">{t('confirm.show_document')}</DisclosureSummary>
              <div className="pb-4 pt-2 max-w-sm">{preview}</div>
            </details>
          )}

          <section aria-labelledby="ctx-h">
            <SectionTitle id="ctx-h">{t('confirm.context_title')}</SectionTitle>
            <div className="mt-5 surface p-5 sm:p-7 grid gap-7">
              <Choice legend={t('ctx.hospital')} name="facility" hint={fromDoc}
                value={context.reference_facility_id ?? 'none'} onChange={(v) => setCtx({ reference_facility_id: v === 'none' ? null : v })}
                options={[{ value: 'wthd-fremont', label: t('ctx.hospital_wthd') }, { value: 'none', label: t('ctx.hospital_other') }]} />
              <Choice legend={t('ctx.setting')} name="setting" hint={fromDoc} value={context.setting} onChange={(v) => setCtx({ setting: v })}
                options={[{ value: 'outpatient', label: t('ctx.outpatient') }, { value: 'inpatient', label: t('ctx.inpatient') }, { value: 'unknown', label: t('ctx.not_sure') }]} />
              <Choice legend={t('ctx.component')} name="component" hint={fromDoc} value={context.component} onChange={(v) => setCtx({ component: v })}
                options={[{ value: 'facility', label: t('ctx.facility') }, { value: 'professional', label: t('ctx.professional') }, { value: 'unknown', label: t('ctx.not_sure') }]} />
              <div className="grid gap-3">
                <Choice legend={t('ctx.payer')} name="payer" hint={fromDoc} value={context.payer}
                  onChange={(v) => setCtx({ payer: v, self_pay_confirmed: v === 'self_pay' ? context.self_pay_confirmed : false })}
                  options={[{ value: 'self_pay', label: t('ctx.self_pay') }, { value: 'insured', label: t('ctx.insured') }, { value: 'unknown', label: t('ctx.not_sure') }]} />
                {context.payer === 'self_pay' && (
                  <label className={`relative flex items-start gap-3 rounded-[12px] border px-4 py-3.5 cursor-pointer transition-colors duration-150 max-w-[40rem] ${context.self_pay_confirmed ? 'border-teal bg-sage' : 'border-line-strong bg-surface hover:border-slate'}`}>
                    <input type="checkbox" checked={context.self_pay_confirmed} onChange={(e) => setCtx({ self_pay_confirmed: e.target.checked })}
                      className="peer absolute inset-0 size-full m-0 opacity-0 cursor-pointer" />
                    <span aria-hidden="true" className={`mt-0.5 grid place-items-center size-5 flex-none rounded-[6px] border transition-colors duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-teal ${context.self_pay_confirmed ? 'bg-teal border-teal text-white' : 'bg-white border-line-strong'}`}>
                      {context.self_pay_confirmed && <Check className="size-3.5" strokeWidth={3} />}
                    </span>
                    <span className="text-[0.95rem]">{t('ctx.self_pay_confirm')}</span>
                  </label>
                )}
              </div>
              <Choice legend={t('ctx.completeness')} name="completeness" hint={fromDoc} value={context.completeness} onChange={(v) => setCtx({ completeness: v })}
                options={[{ value: 'complete', label: t('ctx.complete') }, { value: 'partial', label: t('ctx.partial') }, { value: 'unknown', label: t('ctx.not_sure') }]} />
              <fieldset className="grid gap-2">
                <legend className="font-semibold text-[0.98rem] mb-1">{t('ctx.visit')}</legend>
                <div className="grid grid-cols-2 gap-3 max-w-md">
                  <DateInput label={t('ctx.from')} value={context.service_from} onCommit={(v) => setCtx({ service_from: v })} />
                  <DateInput label={t('ctx.to')} value={context.service_to} onCommit={(v) => setCtx({ service_to: v })} />
                </div>
              </fieldset>
            </div>
          </section>
          {preview && <aside aria-label={t('confirm.document')} className="hidden lg:block sticky top-24 row-span-2">{preview}</aside>}
        </div>

          <section aria-labelledby="lines-h">
            <SectionTitle id="lines-h" note={t('confirm.lines_note')}
              right={<p className="text-[0.85rem] text-slate" aria-live="polite">{editedCount > 0 ? t('confirm.edits_count', { count: editedCount }) : t('confirm.no_edits')}</p>}>
              {t('confirm.lines_title', { count: bill.lines.length })}
            </SectionTitle>
            <div className="mt-5 surface overflow-hidden">
              <LineHeader />
              <ol className="list-none divide-y divide-line">{bill.lines.map((l, i) => <LineEditor key={l.id} line={l} index={i} />)}</ol>
            </div>
            <button type="button" className="btn btn-tertiary mt-3" onClick={() => dispatch({ type: 'addLine' })}><Plus aria-hidden="true" />{t('confirm.add_line')}</button>
            <details className="mt-4 surface px-5 max-w-[50rem]">
              <DisclosureSummary className="font-semibold">{t('gloss.title')}</DisclosureSummary>
              <dl className="pb-5 grid gap-3.5 text-[0.95rem]">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="grid gap-0.5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4"><dt className="font-semibold">{t(`gloss.${n}_t`)}</dt><dd className="text-slate">{t(`gloss.${n}`)}</dd></div>
                ))}
              </dl>
            </details>
          </section>

          <section aria-labelledby="totals-h">
            <SectionTitle id="totals-h" note={t('confirm.totals_note')}>{t('confirm.totals_title')}</SectionTitle>
            <div className="mt-5 surface p-5 sm:p-6 grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl">
              {(['total_charges_cents', 'adjustments_cents', 'payments_cents', 'balance_due_cents'] as const).map((k) => (
                <MoneyInput key={k} label={t(`totals.${k}`)} value={bill.totals[k]} invalidText={t('confirm.invalid_money')} testId={`total-${k}`}
                  onCommit={(v) => dispatch({ type: 'totals', patch: { [k]: v } })} />
              ))}
            </div>
          </section>

          <div className="sticky bottom-0 z-10 -mx-5 sm:mx-0 action-bar border-t border-line sm:border sm:rounded-[14px] bg-surface px-5 pt-3 sm:pb-3 shadow-[0_-8px_24px_-18px_rgb(23_33_31/0.3)] flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-primary btn-lg flex-1 sm:flex-none" onClick={() => { dispatch({ type: 'checked' }); router.push('/results'); }}>{t('confirm.run')}</button>
            {source.kind !== 'manual' && !confirmReset && <button type="button" className="btn btn-tertiary" onClick={() => setConfirmReset(true)}><RotateCcw aria-hidden="true" />{t('confirm.reset')}</button>}
            {confirmReset && (
              <span role="group" aria-label={t('confirm.reset')} className="flex flex-wrap items-center gap-2">
                <span className="text-[0.92rem]">{t('confirm.reset_q')}</span>
                <button type="button" className="btn btn-destructive btn-sm" onClick={() => { dispatch({ type: 'reset' }); setConfirmReset(false); }}>{t('confirm.reset_yes')}</button>
                <button type="button" className="btn btn-tertiary btn-sm" onClick={() => setConfirmReset(false)}>{t('confirm.reset_no')}</button>
              </span>
            )}
            <Link href="/upload" className="btn btn-tertiary sm:ml-auto">{t('confirm.start_over')}</Link>
          </div>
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
    <div className="flex gap-3 rounded-[14px] bg-sage px-5 py-4 max-w-[50rem]">
      <FileCheck2 aria-hidden="true" className="size-5 mt-0.5 flex-none text-teal" />
      <div className="text-teal-ink">
        <p>{body}</p>
        {s.kind === 'sample' && <p className="mt-1 text-[0.88rem] text-teal-ink/80">{t('source.sample_hospital')}</p>}
      </div>
    </div>
  );
}
