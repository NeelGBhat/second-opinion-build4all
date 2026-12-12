'use client';
import Link from 'next/link';
import { useId, useState } from 'react';
import { ArrowLeft, CircleAlert, Copy, Download, Lock, Printer, RefreshCw } from 'lucide-react';
import { buildLetter, buildScript, letterBasis, letterFindings } from '@/lib/letter';
import { useAnalysis } from '@/lib/ui/analysis';
import { useT, useWorksheet, type LetterDraft } from '@/lib/ui/store';
import { EmptyState } from '@/components/empty';
import { BeforeYouCall } from '@/components/next-steps';
import { ReadAloud } from '@/components/read-aloud';
import { PageHeader, WRAP } from '@/components/ui';

export default function LetterPage() {
  const t = useT();
  const a = useAnalysis();
  const { state, dispatch } = useWorksheet();
  const [copied, setCopied] = useState<string | null>(null);
  if (a.status === 'empty') return <EmptyState />;
  if (a.status !== 'ready') return <div className={WRAP}><p role="status" className="pt-12 text-slate">{t('results.loading')}</p></div>;

  const basis = letterBasis(a.result, state.locale);
  const generatedLetter = buildLetter(a.bill, a.result, state.locale);
  const generatedScript = buildScript(a.bill, a.result, state.locale);
  const letterText = state.letter?.text ?? generatedLetter;
  const scriptText = state.script?.text ?? generatedScript;
  const stale = (d: LetterDraft | null) => d !== null && d.basis !== basis;
  const questions = letterFindings(a.result).length;

  async function copy(text: string, what: string) {
    try { await navigator.clipboard.writeText(text); setCopied(what); } catch { setCopied('failed'); }
  }
  /** Saves letter and script as one plain-text file on the person's own device. Nothing is sent anywhere. */
  function download() {
    const url = URL.createObjectURL(new Blob([`${letterText}\n\n\n${t('letter.script_label')}\n\n${scriptText}\n`], { type: 'text/plain;charset=utf-8' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: state.locale === 'es' ? 'carta-facturacion.txt' : 'billing-letter.txt' });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return (
    <>
      <div className={`no-print ${WRAP}`}>
        <PageHeader step={t('app.step', { n: 4 })} title={t('letter.title')} lede={t('letter.lede', { count: questions })} />

        <div className="sticky top-[4.25rem] md:top-[3.75rem] z-10 -mx-5 sm:mx-0 border-y sm:border border-line sm:rounded-[14px] bg-surface/95 backdrop-blur-[6px] px-5 sm:px-4 py-3 flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-primary" onClick={() => window.print()}><Printer aria-hidden="true" />{t('letter.print')}</button>
          <button type="button" className="btn btn-secondary" onClick={() => copy(letterText, 'letter')}><Copy aria-hidden="true" />{t('letter.copy')}</button>
          <button type="button" className="btn btn-secondary" onClick={() => copy(scriptText, 'script')}><Copy aria-hidden="true" />{t('letter.copy_script')}</button>
          <button type="button" className="btn btn-tertiary" onClick={download}><Download aria-hidden="true" />{t('letter.download')}</button>
          <p role="status" className="text-[0.88rem] text-teal font-medium sm:ml-2">{copied === 'failed' ? t('letter.copy_failed') : copied ? t(`letter.copied_${copied}`) : ''}</p>
        </div>
        <p className="mt-4 flex items-center gap-2 text-[0.85rem] text-slate"><Lock aria-hidden="true" className="size-3.5 text-teal" />{t('letter.privacy')}</p>

        <div className="mt-8 grid gap-10 xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-10 items-start">
          <Editor id="letter" label={t('letter.letter_label')} hint={t('letter.letter_hint')} text={letterText} rows={30} paper
            stale={stale(state.letter)} onRebuild={() => dispatch({ type: 'letter', draft: null })}
            onChange={(text) => dispatch({ type: 'letter', draft: { text, basis, locale: state.locale } })} />
          <div className="xl:sticky xl:top-40">
            <Editor id="script" label={t('letter.script_label')} hint={t('letter.script_hint')} text={scriptText} rows={16}
              stale={stale(state.script)} onRebuild={() => dispatch({ type: 'script', draft: null })}
              onChange={(text) => dispatch({ type: 'script', draft: { text, basis, locale: state.locale } })} />
          </div>
        </div>

        <BeforeYouCall className="mt-16 max-w-[52rem]" />

        <div className="mt-12">
          <Link className="btn btn-secondary" href="/results"><ArrowLeft aria-hidden="true" />{t('letter.back')}</Link>
        </div>
      </div>
      <div className="print-only print-letter" aria-hidden="true">{letterText}</div>
    </>
  );
}

function Editor({ id, label, hint, text, rows, stale, paper = false, onRebuild, onChange }: { id: string; label: string; hint: string; text: string; rows: number; stale: boolean; paper?: boolean; onRebuild: () => void; onChange: (s: string) => void }) {
  const t = useT();
  const hintId = useId();
  return (
    <section aria-labelledby={`${id}-h`} className="min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id={`${id}-h`} className="text-[1.25rem] font-semibold tracking-[-0.01em]"><label htmlFor={`${id}-text`}>{label}</label></h2>
          <p id={hintId} className="mt-1 text-[0.88rem] text-slate max-w-[62ch]">{hint}</p>
        </div>
        <ReadAloud text={text} label={label} />
      </div>
      {stale && (
        <div role="status" className="mt-4 flex flex-wrap items-center gap-3 rounded-[12px] bg-amber-soft px-4 py-3">
          <CircleAlert aria-hidden="true" className="size-5 text-amber flex-none" />
          <p className="flex-1 min-w-[14rem] text-[0.92rem]">{t('letter.stale')}</p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onRebuild}><RefreshCw aria-hidden="true" />{t('letter.rebuild')}</button>
        </div>
      )}
      <textarea id={`${id}-text`} data-testid={`${id}-text`} aria-describedby={hintId} rows={rows} value={text} onChange={(e) => onChange(e.target.value)} spellCheck
        className={`field mt-4 block resize-y ${paper ? '!rounded-[18px] !border-line !px-6 !py-7 sm:!px-12 sm:!py-12 text-[1rem] !leading-[1.8] shadow-[var(--shadow-floating)] focus:!shadow-[var(--shadow-floating),0_0_0_3px_rgb(40_103_93/0.18)]' : '!rounded-[14px] !bg-porcelain !p-5 text-[0.95rem]'}`} />
    </section>
  );
}
