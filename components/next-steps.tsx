'use client';
import { useId } from 'react';
import { useT } from '@/lib/ui/store';

const IRS_FAP = 'https://www.irs.gov/charities-non-profits/financial-assistance-policies-faps';

/**
 * Practical steps for the call that don't depend on this app's results. Each is phrased as something to ask,
 * never as something the patient is owed; the one legal fact (501(r)(4)) links to the IRS page that states it.
 */
export function BeforeYouCall({ headingLevel = 2, className = '' }: { headingLevel?: 2 | 3; className?: string }) {
  const t = useT();
  const H = headingLevel === 2 ? 'h2' : 'h3';
  const id = useId();
  return (
    <section aria-labelledby={id} className={className}>
      <H id={id} className={headingLevel === 2 ? 'display text-section' : 'text-[1.25rem] font-semibold tracking-[-0.01em]'}>{t('next.title')}</H>
      <p className="mt-2 text-[0.95rem] text-slate max-w-[56ch]">{t('next.lede')}</p>
      <ol className="mt-5 grid gap-px overflow-hidden rounded-[14px] border border-line bg-line">
        {([1, 2, 3, 4, 5] as const).map((n) => (
          <li key={n} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3 bg-surface px-4 py-3.5">
            <span aria-hidden="true" className="num grid place-items-center size-7 rounded-full bg-sage text-teal-deep text-[0.86rem] font-bold">{n}</span>
            <p className="text-[0.95rem] leading-relaxed">
              {t(`next.${n}`)}
              {n === 3 && (
                <> <a className="link text-[0.86rem]" href={IRS_FAP} target="_blank" rel="noopener noreferrer">{t('next.3_src')}<span className="sr-only"> {t('app.new_tab')}</span></a></>
              )}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
