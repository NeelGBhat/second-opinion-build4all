'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { CircleAlert, Download, FileQuestion, FileUp, Lock, PencilLine } from 'lucide-react';
import { PageHeader, SectionTitle, WRAP } from '@/components/ui';
import { useT, useWorksheet, UNKNOWN_CONTEXT } from '@/lib/ui/store';
import { SAMPLE_CONTEXT, SAMPLE_IDS, SAMPLE_META, sampleDraft, type SampleId } from '@/lib/samples';
import { Bill, emptyBill } from '@/lib/schema/bill';
import type { ExtractionProgress } from '@/lib/extraction';

type Status = { kind: 'idle' } | { kind: 'working'; p: ExtractionProgress | null; name: string } | { kind: 'error'; code: string; limit?: number };

export default function UploadPage() {
  const t = useT();
  const router = useRouter();
  const { dispatch } = useWorksheet();
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const abort = useRef<AbortController | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  function chooseSample(id: SampleId) {
    dispatch({ type: 'load', source: { kind: 'sample', id }, bill: sampleDraft(id), context: { ...UNKNOWN_CONTEXT, ...SAMPLE_CONTEXT[id] } });
    router.push('/confirm');
  }

  function startManual() {
    dispatch({ type: 'load', source: { kind: 'manual' }, bill: emptyBill(), context: UNKNOWN_CONTEXT });
    dispatch({ type: 'addLine' });
    router.push('/confirm');
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    const ctl = new AbortController();
    abort.current = ctl;
    setStatus({ kind: 'working', p: null, name: file.name });
    try {
      const { extractDocument } = await import('@/lib/extraction');
      const r = await extractDocument(file, { signal: ctl.signal, declaredType: file.type, onProgress: (p) => setStatus({ kind: 'working', p, name: file.name }) });
      const bill = Bill.parse({ ...emptyBill(), statement_type: 'itemized', lines: r.lines, totals: r.totals });
      dispatch({ type: 'load', source: { kind: 'upload', fileName: file.name, method: r.method, pages: r.pageCount, warnings: r.warnings.length }, bill, context: UNKNOWN_CONTEXT });
      if (bill.lines.length === 0) dispatch({ type: 'addLine' });
      setStatus({ kind: 'idle' });
      router.push('/confirm');
    } catch (e) {
      const err = e as { code?: string; limit?: number };
      setStatus({ kind: 'error', code: err.code ?? 'corrupt', limit: err.limit });
    } finally {
      abort.current = null;
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  const [over, setOver] = useState(false);
  const working = status.kind === 'working';
  const stageText = working && status.p
    ? t(`extract.stage.${status.p.stage}`, { page: status.p.page ?? null, pages: status.p.pageCount ?? null })
    : t('extract.stage.validating', {});

  return (
    <div className={WRAP}>
      <PageHeader step={t('app.step', { n: 1 })} title={t('upload.title')} lede={t('upload.lede')} />

      <section id="samples" aria-labelledby="samples-h" className="scroll-mt-24">
        <SectionTitle id="samples-h" note={t('upload.samples_note')}>{t('upload.samples_title')}</SectionTitle>
        <ul className="mt-6 grid gap-5 md:grid-cols-3">
          {SAMPLE_IDS.map((id) => (
            <li key={id} className="group surface-raised grid grid-rows-[auto_1fr] hover:shadow-[var(--shadow-floating)]">
              <div className="relative h-52 overflow-hidden rounded-t-[14px] bg-stone/70 border-b border-line">
                <Image src={SAMPLE_META[id].png} alt={t('upload.preview_alt', { id })} width={1020} height={1320}
                  className="absolute left-1/2 top-5 w-[78%] -translate-x-1/2 rotate-[-1.5deg] rounded-[4px] shadow-[0_12px_30px_-12px_rgb(23_33_31/0.35)] transition-transform duration-300 [transition-timing-function:var(--ease-out-quart)] group-hover:-translate-y-1" sizes="(min-width: 768px) 22vw, 70vw" />
              </div>
              <div className="p-5 grid content-between gap-4">
                <div>
                  <h3 className="text-card font-semibold">{t(`sample.${id}.title`)}</h3>
                  <p className="mt-1.5 text-[0.92rem] text-slate">{t(`sample.${id}.desc`)}</p>
                </div>
                <div className="grid gap-3">
                  <button type="button" className="btn btn-primary w-full" onClick={() => chooseSample(id)}>{t('upload.use_sample', { id })}</button>
                  <p className="flex flex-wrap gap-x-4 gap-y-1 text-[0.85rem]">
                    <a className="link inline-flex items-center gap-1" href={SAMPLE_META[id].pdf} download={`second-opinion-sample-${id}.pdf`}><Download aria-hidden="true" className="size-3.5" />{t('upload.download_pdf')}</a>
                    <a className="link inline-flex items-center gap-1" href={SAMPLE_META[id].pdf.replace('bill.pdf', 'bill-scan.pdf')} download={`second-opinion-sample-${id}-scan.pdf`}><Download aria-hidden="true" className="size-3.5" />{t('upload.download_scan')}</a>
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-16 grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-12">
        <section id="document" aria-labelledby="doc-h" className="scroll-mt-24">
          <SectionTitle id="doc-h" note={t('upload.doc_note')}>{t('upload.doc_title')}</SectionTitle>
          <label
            onDragOver={(e) => { if (!working) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); if (!working) onFile(e.dataTransfer.files?.[0]); }}
            className={`dropzone group mt-6 grid justify-items-center gap-3 rounded-[16px] px-6 py-10 text-center cursor-pointer transition-[background-color,transform] duration-300 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-teal ${over ? 'is-over bg-sage scale-[1.01]' : 'bg-surface'} ${working ? 'pointer-events-none opacity-60' : ''}`}>
            <span aria-hidden="true" className="sheets relative h-16 w-14 mb-1">
              <span className="sheet absolute inset-0 rounded-[4px] bg-white border border-line-strong" style={{ ['--k' as string]: -1 }} />
              <span className="sheet absolute inset-0 rounded-[4px] bg-white border border-line-strong" style={{ ['--k' as string]: 1 }} />
              <span className="sheet absolute inset-0 rounded-[4px] bg-white border border-line-strong grid place-items-center text-teal" style={{ ['--k' as string]: 0 }}><FileUp className="size-6" /></span>
            </span>
            <span className="font-semibold text-[1.02rem]">{t('upload.drop')}</span>
            <span className="text-[0.85rem] text-slate">{t('upload.drop_or')}</span>
            <span className="btn btn-secondary">{t('upload.choose_file')}</span>
            <input ref={fileInput} type="file" className="sr-only" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
              disabled={working} onChange={(e) => onFile(e.target.files?.[0])} />
            <span className="text-[0.8rem] text-slate">{t('upload.doc_limits', { mb: 10, pages: 6 })}</span>
          </label>

          <div aria-live="polite" className="mt-4 min-h-6">
            {working && (
              <div className="surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[0.95rem]">{t('upload.reading', { name: status.name })} <span className="text-slate">{stageText}</span></p>
                  <button type="button" className="btn btn-tertiary btn-sm" onClick={() => abort.current?.abort()}>{t('upload.cancel')}</button>
                </div>
                <progress className="w-full mt-3" max={1} value={status.p?.progress ?? 0} aria-label={t('upload.progress')} />
              </div>
            )}
          </div>
          {status.kind === 'error' && (
            <div role="alert" className="mt-2 rounded-[14px] border border-clinical/30 bg-clinical-soft p-5">
              <p className="flex items-center gap-2 font-semibold text-clinical"><CircleAlert aria-hidden="true" className="size-5" />{t('extract.failed')}</p>
              <p className="mt-1.5">{t(`extract.error.${status.code}`, { limit: status.limit ?? null })}</p>
              <p className="mt-4 flex flex-wrap gap-3">
                <button type="button" className="btn btn-secondary" onClick={() => fileInput.current?.click()}>{t('upload.try_another')}</button>
                <button type="button" className="btn btn-tertiary" onClick={startManual}>{t('upload.type_instead')}</button>
              </p>
            </div>
          )}
        </section>

        <aside className="grid content-start gap-5">
          <div className="rounded-[14px] bg-sage p-6">
            <p className="flex items-center gap-2 font-semibold text-teal-ink"><Lock aria-hidden="true" className="size-4.5" />{t('upload.private')}</p>
            <p className="mt-2 text-[0.95rem] text-teal-ink/85">{t('upload.doc_privacy')}</p>
          </div>
          <section aria-labelledby="manual-h" className="surface p-6">
            <h2 id="manual-h" className="text-card font-semibold flex items-center gap-2"><PencilLine aria-hidden="true" className="size-4.5 text-teal" />{t('upload.manual_title')}</h2>
            <p className="mt-1.5 text-[0.95rem] text-slate">{t('upload.manual_note')}</p>
            <button type="button" className="btn btn-secondary mt-4" onClick={startManual}>{t('upload.manual_start')}</button>
          </section>
          <section aria-labelledby="summary-h" className="surface p-6">
            <h2 id="summary-h" className="text-card font-semibold flex items-center gap-2"><FileQuestion aria-hidden="true" className="size-4.5 text-teal" />{t('upload.summary_title')}</h2>
            <p className="mt-1.5 text-[0.95rem] text-slate">{t('upload.summary_note')}</p>
            <Link href="/request" className="btn btn-secondary mt-4">{t('upload.summary_cta')}</Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
