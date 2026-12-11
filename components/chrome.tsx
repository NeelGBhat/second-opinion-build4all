'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useT, useWorksheet } from '@/lib/ui/store';
import type { Locale } from '@/lib/i18n';

const STEPS = [
  { href: '/upload', key: 'nav.document' },
  { href: '/confirm', key: 'nav.confirm' },
  { href: '/results', key: 'nav.results' },
  { href: '/letter', key: 'nav.letter' },
] as const;

export function LanguageSwitch() {
  const { state, dispatch } = useWorksheet();
  const t = useT();
  const opt = (l: Locale, label: string) => (
    <button type="button" lang={l} aria-pressed={state.locale === l} onClick={() => dispatch({ type: 'locale', locale: l })}
      className={`px-2.5 min-h-9 rounded-[3px] text-sm font-semibold ${state.locale === l ? 'bg-ink text-white' : 'text-ink hover:bg-white'}`}>
      {label}
    </button>
  );
  return (
    <div role="group" aria-label={t('nav.language')} className="flex items-center gap-1 border border-rule-strong rounded p-0.5">
      {opt('en', 'English')}{opt('es', 'Español')}
    </div>
  );
}

export function SiteHeader() {
  const t = useT();
  const path = usePathname();
  const { state } = useWorksheet();
  return (
    <header className="no-print border-b border-rule bg-paper">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:m-2 focus:p-2 focus:bg-white">{t('nav.skip')}</a>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Link href="/" className="font-serif text-xl font-semibold tracking-tight mr-auto">Second Opinion</Link>
        <nav aria-label={t('nav.steps')} className="order-3 sm:order-none w-full sm:w-auto">
          <ol className="flex gap-1 text-sm overflow-x-auto">
            {STEPS.map((s, i) => {
              const here = path === s.href;
              const enabled = i === 0 || !!state.bill;
              const label = <><span className="num text-graphite mr-1">{i + 1}</span>{t(s.key)}</>;
              return (
                <li key={s.href}>
                  {enabled ? (
                    <Link href={s.href} aria-current={here ? 'step' : undefined}
                      className={`inline-flex items-center min-h-9 px-2 rounded-[3px] whitespace-nowrap ${here ? 'bg-white font-semibold border border-rule-strong' : 'hover:bg-white'}`}>{label}</Link>
                  ) : (
                    <span aria-disabled="true" className="inline-flex items-center min-h-9 px-2 text-graphite/70 whitespace-nowrap">{label}</span>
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
    <footer className="no-print border-t border-rule text-sm text-graphite">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 grid gap-2 sm:grid-cols-[1fr_auto]">
        <p className="max-w-[68ch]">{t('footer.disclaimer')}</p>
        <Link className="link" href="/about-the-data">{t('footer.about')}</Link>
      </div>
    </footer>
  );
}
