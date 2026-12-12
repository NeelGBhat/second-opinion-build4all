'use client';
import Link from 'next/link';
import { useId, useState } from 'react';
import { ArrowRight, Copy, Download, Printer } from 'lucide-react';
import { buildRequestLetter } from '@/lib/letter/request';
import type { Locale } from '@/lib/i18n';
import { useT, useWorksheet } from '@/lib/ui/store';
import { BeforeYouCall } from '@/components/next-steps';
import { ReadAloud } from '@/components/read-aloud';
import { PageHeader, WRAP } from '@/components/ui';

export default function RequestPage() {
  const t = useT();
  const { state } = useWorksheet();
  // Edits belong to the language they were written in; switching language shows that language's letter.
  const [draft, setDraft] = useState<{ text: string; locale: Locale } | null>(null);
  const [copied, setCopied] = useState<'ok' | 'failed' | null>(null);
  const hintId = useId();
  const text = draft && draft.locale === state.locale ? draft.text : buildRequestLetter(state.locale);

  async function copy() {
    try { await navigator.clipboard.writeText(text); setCopied('ok'); } catch { setCopied('failed'); }
  }
  /** Saved on the person's own device. Nothing is sent anywhere. */
  function download() {
    const url = URL.createObjectURL(new Blob([`${text}\n`], { type: 'text/plain;charset=utf-8' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: state.locale === 'es' ? 'solicitud-factura-detallada.txt' : 'itemized-bill-request.txt' });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return (
    <>
      <div className={`no-print ${WRAP}`}>
        <PageHeader title={t('req.title')} lede={t('req.lede')} />
        <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-12 items-start">
          <section aria-labelledby="req-h" className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="req-h" className="text-[1.25rem] font-semibold tracking-[-0.01em]"><label htmlFor="request-text">{t('req.label')}</label></h2>
                <p id={hintId} className="mt-1 text-[0.88rem] text-slate max-w-[62ch]">{t('req.hint')}</p>
              </div>
              <ReadAloud text={text} label={t('req.label')} />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button type="button" className="btn btn-primary" onClick={() => window.print()}><Printer aria-hidden="true" />{t('letter.print')}</button>
              <button type="button" className="btn btn-secondary" onClick={copy}><Copy aria-hidden="true" />{t('letter.copy')}</button>
              <button type="button" className="btn btn-tertiary" onClick={download}><Download aria-hidden="true" />{t('req.download')}</button>
              <p role="status" className="text-[0.88rem] text-teal font-medium sm:ml-2">{copied === 'failed' ? t('letter.copy_failed') : copied ? t('req.copied') : ''}</p>
            </div>
            <textarea id="request-text" data-testid="request-text" aria-describedby={hintId} rows={26} value={text} spellCheck
              onChange={(e) => setDraft({ text: e.target.value, locale: state.locale })}
              className="field mt-4 block resize-y !rounded-[18px] !border-line !px-6 !py-7 sm:!px-12 sm:!py-12 text-[1rem] !leading-[1.8] shadow-[var(--shadow-floating)] focus:!shadow-[var(--shadow-floating),0_0_0_3px_rgb(40_103_93/0.18)]" />
          </section>
          <aside className="rounded-[14px] bg-sage p-6 xl:sticky xl:top-24">
            <p className="font-semibold text-teal-ink">{t('req.next_title')}</p>
            <p className="mt-1.5 text-[0.95rem] text-teal-ink/85">{t('req.next_body')}</p>
            <Link href="/upload" className="btn btn-primary mt-4">{t('req.next_cta')}<ArrowRight aria-hidden="true" /></Link>
          </aside>
        </div>
        <BeforeYouCall className="mt-16 max-w-[52rem]" />
      </div>
      <div className="print-only print-letter" aria-hidden="true">{text}</div>
    </>
  );
}
