'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Check } from 'lucide-react';
import { motion } from 'motion/react';
import { useT, useWorksheet } from '@/lib/ui/store';
import type { Locale } from '@/lib/i18n';
import { LogoMark, WRAP } from './ui';

const STEPS = [
  { href: '/upload', key: 'nav.document' },
  { href: '/confirm', key: 'nav.confirm' },
  { href: '/results', key: 'nav.results' },
  { href: '/letter', key: 'nav.letter' },
] as const;

export function LanguageSwitch() {
  const { state, dispatch } = useWorksheet();
  const t = useT();
  const opt = (l: Locale, label: string, short: string) => {
    const on = state.locale === l;
    return (
      <button type="button" lang={l} aria-pressed={on} onClick={() => dispatch({ type: 'locale', locale: l })}
        className={`min-h-11 min-w-11 px-2.5 rounded-[9px] text-[0.9rem] font-medium cursor-pointer transition-colors duration-150 ${on ? 'bg-surface text-charcoal shadow-[0_1px_2px_rgb(23_33_31/0.08)]' : 'text-slate-deep hover:text-charcoal'}`}>
        <span className="sm:hidden" aria-hidden="true">{short}</span><span className="sr-only sm:not-sr-only">{label}</span>
      </button>
    );
  };
  return (
    <div role="group" aria-label={t('nav.language')} className="flex items-center gap-0.5 p-0.5 rounded-[11px] bg-stone">
      {opt('en', 'English', 'EN')}{opt('es', 'Español', 'ES')}
    </div>
  );
}

export function Wordmark() {
  return (
    <Link href="/" className="inline-flex items-center gap-2 mr-auto rounded-[8px] text-teal">
      <LogoMark className="size-7" />
      <span className="text-[1.3rem] font-bold leading-none text-charcoal tracking-[-0.02em]">Second Opinion</span>
    </Link>
  );
}

export function SiteHeader() {
  const t = useT();
  const path = usePathname();
  const { state } = useWorksheet();
  const current = STEPS.findIndex((s) => s.href === path);
  return (
    <header className="site-header no-print sticky top-0 z-30 bg-porcelain/92 backdrop-blur-[6px] border-b border-line/70">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-40 focus:m-2 focus:px-4 focus:py-3 focus:rounded-[10px] focus:bg-surface focus:font-semibold focus:shadow-lg">{t('nav.skip')}</a>
      <div className={`${WRAP} py-2.5 flex flex-wrap items-center gap-x-6 gap-y-1`}>
        <Wordmark />
        <nav aria-label={t('nav.steps')} className="order-3 md:order-none w-full md:w-auto -mx-1 md:mx-0">
          <ol className="relative isolate flex flex-wrap items-center">
            {STEPS.map((s, i) => {
              const here = i === current;
              const done = current > i;
              const enabled = i === 0 || !!state.bill;
              const dot = (
                <span aria-hidden="true" className={`grid place-items-center size-5 rounded-full text-[0.7rem] font-semibold num transition-colors ${here ? 'bg-teal text-white' : done ? 'bg-sage text-teal' : 'bg-stone text-slate-deep'}`}>
                  {done ? <Check className="size-3" strokeWidth={3} /> : i + 1}
                </span>
              );
              const cls = `inline-flex items-center gap-1 sm:gap-1.5 min-h-11 px-1 sm:px-2.5 rounded-[9px] whitespace-nowrap text-[0.8rem] min-[380px]:text-[0.84rem] sm:text-[0.92rem]`;
              return (
                <li key={s.href} className="flex items-center">
                  {i > 0 && <span aria-hidden="true" className="hidden sm:block w-4 h-px bg-line-strong" />}
                  {enabled ? (
                    <Link href={s.href} aria-current={here ? 'step' : undefined}
                      className={`${cls} relative font-semibold transition-colors duration-150 ${here ? 'text-charcoal' : 'text-slate hover:text-charcoal hover:bg-stone/60'}`}>
                      {here && <motion.span aria-hidden="true" layoutId="step-pill" transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                        className="absolute inset-y-1.5 inset-x-0 -z-10 rounded-[9px] bg-surface shadow-[0_1px_2px_rgb(23_33_31/0.08),0_4px_10px_-4px_rgb(23_33_31/0.14)]" />}
                      {dot}{t(s.key)}</Link>
                  ) : (
                    <span aria-disabled="true" className={`${cls} text-slate/70`}>{dot}{t(s.key)}</span>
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
    <footer className="no-print border-t border-line mt-20">
      <div className={`${WRAP} py-10 grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start text-[0.92rem] text-slate`}>
        <div className="grid gap-3 max-w-[64ch]">
          <p className="inline-flex items-center gap-2 text-teal"><LogoMark className="size-5" /><span className="text-[1.05rem] font-bold text-charcoal">Second Opinion</span></p>
          <p>{t('footer.disclaimer')}</p>
        </div>
        <nav aria-label={t('more.title')}>
          <ul className="grid gap-2.5 list-none">
            <li><Link className="link" href="/prices">{t('more.prices_t')}</Link></li>
            <li><Link className="link" href="/request">{t('more.request_t')}</Link></li>
            <li><Link className="link" href="/about-the-data">{t('footer.about')}</Link></li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
