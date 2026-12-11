'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useT, useWorksheet } from '@/lib/ui/store';
import type { Locale } from '@/lib/i18n';
import { Tick } from './marks';

const STEPS = [
  { href: '/upload', key: 'nav.document' },
  { href: '/confirm', key: 'nav.confirm' },
  { href: '/results', key: 'nav.results' },
  { href: '/letter', key: 'nav.letter' },
] as const;

export function LanguageSwitch() {
  const { state, dispatch } = useWorksheet();
  const t = useT();
  const opt = (l: Locale, label: string) => {
    const on = state.locale === l;
    return (
      <button type="button" lang={l} aria-pressed={on} onClick={() => dispatch({ type: 'locale', locale: l })}
        className={`min-h-10 px-2.5 rounded-[3px] text-[0.95rem] font-bold cursor-pointer ${on ? '' : 'text-graphite hover:text-ink hover:bg-white'}`}>
        <span className={on ? 'hl hl-yellow' : ''}>{label}</span>
      </button>
    );
  };
  return (
    <div role="group" aria-label={t('nav.language')} className="flex items-center gap-0.5">
      {opt('en', 'English')}{opt('es', 'Español')}
    </div>
  );
}

export function Wordmark() {
  return (
    <Link href="/" className="group inline-flex items-end gap-1 mr-auto rounded-[3px]">
      <span className="display text-[1.45rem] sm:text-[1.6rem] leading-none">Second Opinion</span>
      <Tick className="size-7 -mb-0.5 -ml-0.5" />
    </Link>
  );
}

export function SiteHeader() {
  const t = useT();
  const path = usePathname();
  const { state } = useWorksheet();
  return (
    <header className="no-print">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-2 focus:p-3 focus:bg-white focus:font-bold">{t('nav.skip')}</a>
      <div className="mx-auto max-w-[84rem] px-3 sm:px-6 pt-4 pb-2 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Wordmark />
        <nav aria-label={t('nav.steps')} className="order-3 md:order-none w-full md:w-auto">
          <ol className="flex flex-wrap items-center gap-x-0.5">
            {STEPS.map((s, i) => {
              const here = path === s.href;
              const enabled = i === 0 || !!state.bill;
              const label = (
                <>
                  <span className="print text-[0.8rem] text-graphite mr-1.5" aria-hidden="true">{i + 1}</span>
                  <span className={here ? 'hl hl-yellow' : ''}>{t(s.key)}</span>
                </>
              );
              return (
                <li key={s.href}>
                  {enabled ? (
                    <Link href={s.href} aria-current={here ? 'step' : undefined}
                      className={`inline-flex items-center min-h-10 px-2 rounded-[3px] whitespace-nowrap font-bold ${here ? '' : 'hover:bg-white'}`}>{label}</Link>
                  ) : (
                    <span aria-disabled="true" className="inline-flex items-center min-h-10 px-2 whitespace-nowrap text-graphite">{label}</span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
        <LanguageSwitch />
      </div>
    </header>
  );
}

export function SiteFooter() {
  const t = useT();
  return (
    <footer className="no-print">
      <div className="mx-auto max-w-[84rem] px-3 sm:px-6 py-8 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline text-[0.95rem] text-graphite">
        <p className="max-w-[72ch]">{t('footer.disclaimer')}</p>
        <Link className="link" href="/about-the-data">{t('footer.about')}</Link>
      </div>
    </footer>
  );
}
