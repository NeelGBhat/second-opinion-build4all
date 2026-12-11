'use client';
import Link from 'next/link';
import { useT, useWorksheet } from '@/lib/ui/store';
import { formatMoney } from '@/lib/i18n';

/** Sample A, line 3, exactly as printed — and the patient's check written under it. */
function HeroLine() {
  const t = useT();
  const { state } = useWorksheet();
  const m = (c: number) => formatMoney(c, state.locale);
  return (
    <figure className="bg-sheet border border-rule rounded-md p-4 sm:p-6" aria-labelledby="hero-cap">
      <div className="text-xs text-graphite mb-3">{t('home.figure_label')}</div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] gap-x-3 sm:gap-x-6 items-baseline text-sm sm:text-base border-y border-rule py-2">
        <span className="font-medium [overflow-wrap:anywhere]">PROCHLORPERAZINE INJ UP TO 10 MG</span>
        <span className="num text-right">2</span>
        <span className="num text-right">102.82</span>
        <span className="num text-right font-semibold">308.46</span>
      </div>
      <p className="ink ink-rule pl-3 mt-3 text-base sm:text-lg">
        2 × {m(10282)} = {m(20564)} <span className="text-graphite">·</span> {t('home.figure_printed')} {m(30846)}
      </p>
      <figcaption id="hero-cap" className="mt-3 text-sm text-graphite">{t('home.figure_caption', { amount: 10282 })}</figcaption>
    </figure>
  );
}

export default function Home() {
  const t = useT();
  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-16 items-start pt-4 sm:pt-10">
      <section aria-labelledby="home-title" className="max-w-[60ch]">
        <h1 id="home-title" className="font-serif text-display font-semibold text-balance">{t('home.title')}</h1>
        <p className="mt-4 text-lg leading-relaxed">{t('home.lede')}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/upload#samples" className="btn btn-primary">{t('home.cta_sample')}</Link>
          <Link href="/upload#document" className="btn btn-secondary">{t('home.cta_document')}</Link>
        </div>
        <p className="mt-4 text-sm text-graphite">{t('home.privacy')}</p>
      </section>
      <HeroLine />
      <section aria-labelledby="home-how" className="lg:col-span-2 max-w-[68ch]">
        <h2 id="home-how" className="font-serif text-2xl font-semibold">{t('home.how_title')}</h2>
        <ol className="mt-4 grid gap-3 list-decimal pl-5 marker:num marker:text-graphite">
          <li>{t('home.how_1')}</li><li>{t('home.how_2')}</li><li>{t('home.how_3')}</li><li>{t('home.how_4')}</li>
        </ol>
        <h2 className="font-serif text-2xl font-semibold mt-10">{t('home.limits_title')}</h2>
        <ul className="mt-4 grid gap-2 list-disc pl-5">
          <li>{t('home.limit_1')}</li><li>{t('home.limit_2')}</li><li>{t('home.limit_3')}</li><li>{t('home.limit_4')}</li>
        </ul>
        <p className="mt-6"><Link className="link" href="/about-the-data">{t('home.about_link')}</Link></p>
      </section>
    </div>
  );
}
