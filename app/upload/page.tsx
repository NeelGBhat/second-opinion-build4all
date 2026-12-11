'use client';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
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

  const working = status.kind === 'working';
  const stageText = working && status.p
    ? t(`extract.stage.${status.p.stage}`, { page: status.p.page ?? null, pages: status.p.pageCount ?? null })
    : t('extract.stage.validating', {});

  return (
    <div className="sheet px-5 py-8 sm:px-10 sm:py-10">
      <h1 className="display text-title">{t('upload.title')}</h1>
      <p className="mt-3 max-w-[62ch] text-lg">{t('upload.lede')}</p>

      <section id="samples" aria-labelledby="samples-h" className="mt-10 scroll-mt-6">
        <h2 id="samples-h" className="display text-[1.6rem] leading-tight">{t('upload.samples_title')}</h2>
        <p className="mt-2 max-w-[68ch] text-graphite">{t('upload.samples_note')}</p>
        <ul className="mt-5 grid gap-6 md:grid-cols-3">
          {SAMPLE_IDS.map((id) => (
            <li key={id} className="grid content-start gap-3 border-t-2 border-ink pt-3">
              <h3 className="font-semibold text-lg">{t(`sample.${id}.title`)}</h3>
              <p className="text-sm text-graphite min-h-[3lh]">{t(`sample.${id}.desc`)}</p>
              <Image src={SAMPLE_META[id].png} alt={t('upload.preview_alt', { id })} width={1020} height={1320}
                className="w-full h-auto border border-rule bg-white" sizes="(min-width: 768px) 30vw, 90vw" />
              <button type="button" className="btn btn-primary" onClick={() => chooseSample(id)}>{t('upload.use_sample', { id })}</button>
              <p className="text-sm flex flex-wrap gap-x-4">
                <a className="link" href={SAMPLE_META[id].pdf} download={`second-opinion-sample-${id}.pdf`}>{t('upload.download_pdf')}</a>
                <a className="link" href={SAMPLE_META[id].pdf.replace('bill.pdf', 'bill-scan.pdf')} download={`second-opinion-sample-${id}-scan.pdf`}>{t('upload.download_scan')}</a>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section id="document" aria-labelledby="doc-h" className="mt-14 scroll-mt-6 max-w-[68ch]">
        <h2 id="doc-h" className="display text-[1.6rem] leading-tight">{t('upload.doc_title')}</h2>
        <p className="mt-2">{t('upload.doc_note')}</p>
        <ul className="mt-2 text-sm text-graphite list-disc pl-5">
          <li>{t('upload.doc_limits', { mb: 10, pages: 6 })}</li>
          <li>{t('upload.doc_privacy')}</li>
        </ul>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className={`btn btn-secondary focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-pen ${working ? 'opacity-50 pointer-events-none' : ''}`}>
            {t('upload.choose_file')}
            <input ref={fileInput} type="file" className="sr-only" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
              disabled={working} onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
          {working && <button type="button" className="btn btn-quiet" onClick={() => abort.current?.abort()}>{t('upload.cancel')}</button>}
        </div>
        <div aria-live="polite" className="mt-4 min-h-6">
          {working && (
            <div>
              <p>{t('upload.reading', { name: status.name })} {stageText}</p>
              <progress className="w-full mt-2 accent-pen" max={1} value={status.p?.progress ?? 0} aria-label={t('upload.progress')} />
            </div>
          )}
        </div>
        {status.kind === 'error' && (
          <div role="alert" className="mt-2 border-2 border-alert bg-white p-3">
            <p className="font-semibold">{t('extract.failed')}</p>
            <p>{t(`extract.error.${status.code}`, { limit: status.limit ?? null })}</p>
            <p className="mt-2 flex flex-wrap gap-3">
              <button type="button" className="btn btn-secondary" onClick={() => fileInput.current?.click()}>{t('upload.try_another')}</button>
              <button type="button" className="btn btn-quiet" onClick={startManual}>{t('upload.type_instead')}</button>
            </p>
          </div>
        )}
      </section>

      <section aria-labelledby="manual-h" className="mt-14 max-w-[68ch]">
        <h2 id="manual-h" className="display text-[1.6rem] leading-tight">{t('upload.manual_title')}</h2>
        <p className="mt-2">{t('upload.manual_note')}</p>
        <button type="button" className="btn btn-secondary mt-4" onClick={startManual}>{t('upload.manual_start')}</button>
      </section>
    </div>
  );
}
