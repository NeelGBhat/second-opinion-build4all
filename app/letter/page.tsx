'use client';
import Link from 'next/link';
import { useId, useState } from 'react';
import { buildLetter, buildScript, letterBasis, letterFindings } from '@/lib/letter';
import { useAnalysis } from '@/lib/ui/analysis';
import { useT, useWorksheet, type LetterDraft } from '@/lib/ui/store';
import { EmptyState } from '@/components/empty';
import { ReadAloud } from '@/components/read-aloud';

export default function LetterPage() {
  const t = useT();
  const a = useAnalysis();
  const { state, dispatch } = useWorksheet();
  const [copied, setCopied] = useState<string | null>(null);
  if (a.status === 'empty') return <EmptyState />;
  if (a.status !== 'ready') return <p role="status" className="pt-6">{t('results.loading')}</p>;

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

  return (
    <>
      <div className="no-print sheet px-5 py-8 sm:px-10 sm:py-10">
        <h1 className="display text-title">{t('letter.title')}</h1>
        <p className="mt-3 max-w-[66ch] text-lg">{t('letter.lede', { count: questions })}</p>
        <p className="mt-2 max-w-[66ch] text-sm text-graphite">{t('letter.privacy')}</p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>{t('letter.print')}</button>
          <button type="button" className="btn btn-secondary" onClick={() => copy(letterText, 'letter')}>{t('letter.copy')}</button>
          <button type="button" className="btn btn-secondary" onClick={() => copy(scriptText, 'script')}>{t('letter.copy_script')}</button>
        </div>
        <p role="status" className="mt-2 min-h-6 text-sm">{copied === 'failed' ? t('letter.copy_failed') : copied ? t(`letter.copied_${copied}`) : ''}</p>

        <Editor id="letter" label={t('letter.letter_label')} hint={t('letter.letter_hint')} text={letterText} rows={28}
          stale={stale(state.letter)} onRebuild={() => dispatch({ type: 'letter', draft: null })}
          onChange={(text) => dispatch({ type: 'letter', draft: { text, basis, locale: state.locale } })} />
        <Editor id="script" label={t('letter.script_label')} hint={t('letter.script_hint')} text={scriptText} rows={14}
          stale={stale(state.script)} onRebuild={() => dispatch({ type: 'script', draft: null })}
          onChange={(text) => dispatch({ type: 'script', draft: { text, basis, locale: state.locale } })} />

        <div className="mt-10 flex flex-wrap gap-3 border-t border-ink pt-6">
          <Link className="btn btn-secondary" href="/results">{t('letter.back')}</Link>
        </div>
      </div>
      <div className="print-only print-letter" aria-hidden="true">{letterText}</div>
    </>
  );
}

function Editor({ id, label, hint, text, rows, stale, onRebuild, onChange }: { id: string; label: string; hint: string; text: string; rows: number; stale: boolean; onRebuild: () => void; onChange: (s: string) => void }) {
  const t = useT();
  const hintId = useId();
  return (
    <section aria-labelledby={`${id}-h`} className="mt-10">
      <h2 id={`${id}-h`} className="display text-[1.6rem] leading-tight"><label htmlFor={`${id}-text`}>{label}</label></h2>
      <p id={hintId} className="mt-1 text-sm text-graphite max-w-[70ch]">{hint}</p>
      <ReadAloud text={text} label={label} />
      {stale && (
        <div role="status" className="mt-3 border-2 border-ink bg-hl-yellow/40 p-3 max-w-[70ch]">
          <p>{t('letter.stale')}</p>
          <button type="button" className="btn btn-secondary mt-2" onClick={onRebuild}>{t('letter.rebuild')}</button>
        </div>
      )}
      <textarea id={`${id}-text`} data-testid={`${id}-text`} aria-describedby={hintId} className="field sheet mt-3 !p-5 sm:!p-8 !border-rule text-[1.05rem] leading-relaxed max-w-[76ch] block"
        rows={rows} value={text} onChange={(e) => onChange(e.target.value)} spellCheck />
    </section>
  );
}
