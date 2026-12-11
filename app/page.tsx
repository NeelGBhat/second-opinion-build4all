'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ArrowRight, BadgeCheck, CalendarClock, FileText, Languages, Lock, Printer, ScanSearch, SquarePen, Volume2 } from 'lucide-react';
import manifest from '@/data/seed/manifest.json';
import evalReport from '@/reports/eval/latest.json';
import { analyze } from '@/lib/engine';
import { applyConfirmations } from '@/lib/confirm/apply';
import { formatDate, formatMoney } from '@/lib/i18n';
import { buildLetter } from '@/lib/letter';
import { SAMPLE_CONTEXT, sampleDraft } from '@/lib/samples';
import type { Bill } from '@/lib/schema/bill';
import { useSnapshot } from '@/lib/ui/analysis';
import { UNKNOWN_CONTEXT, useT, useWorksheet } from '@/lib/ui/store';
import { DEMO_LINE, HeroScene, LineAnatomy, LiveTable, Reveal } from '@/components/landing';
import { Status, WRAP } from '@/components/ui';

const MRF_DATE = manifest.sources.find((s) => s.family === 'HOSPITAL_MRF')?.effective_start ?? null;
const CTX = { ...UNKNOWN_CONTEXT, ...SAMPLE_CONTEXT.A };
const CHECK_GROUPS = [
  { key: 'land.group_bill', rules: ['R4', 'R1', 'R8', 'R10'] },
  { key: 'land.group_hospital', rules: ['R5', 'R6', 'R7'] },
  { key: 'land.group_medicare', rules: ['R2', 'R3', 'R9'] },
] as const;
/** Checks whose reference file is not in this build (AMA licence gate); shown honestly as unavailable. */
const NOT_LOADED = new Set(['R3', 'R9']);

export default function Home() {
  const t = useT();
  const { state, dispatch } = useWorksheet();
  const router = useRouter();
  const locale = state.locale;
  const snapshot = useSnapshot();
  const draft = useMemo(() => sampleDraft('A'), []);
  const [qty, setQty] = useState(Number(draft.lines.find((l) => l.id === DEMO_LINE)?.quantity ?? '1'));
  const bill: Bill = useMemo(() => {
    const lines = draft.lines.map((l) => (l.id === DEMO_LINE ? { ...l, quantity: String(qty) } : l));
    return applyConfirmations({ ...draft, lines }, CTX);
  }, [draft, qty]);
  const result = useMemo(() => (snapshot ? analyze(bill, snapshot) : null), [bill, snapshot]);
  const letter = useMemo(() => (result ? buildLetter(bill, result, locale) : ''), [bill, result, locale]);
  const headline = result?.headline.amount_cents ?? null;
  const openSample = () => {
    dispatch({ type: 'load', source: { kind: 'sample', id: 'A' }, bill: sampleDraft('A'), context: CTX });
    router.push('/confirm');
  };

  const actions = (dark = false) => (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className={`btn btn-lg ${dark ? 'bg-white text-teal-ink hover:bg-sage' : 'btn-primary'}`} onClick={openSample}>
        {t('home.open_sample')}<ArrowRight aria-hidden="true" />
      </button>
      <Link href="/upload#document" className={`btn btn-lg ${dark ? 'text-white border-white/35 hover:border-white' : 'btn-secondary'}`}>{t('land.cta_own')}</Link>
    </div>
  );

  return (
    <>
      {/* 1 · Purpose */}
      <section aria-labelledby="home-title" className="relative overflow-hidden grain">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(70%_60%_at_78%_38%,#ffffff_0%,rgb(255_255_255/0)_70%),linear-gradient(180deg,#f8f7f4_0%,#f1efea_100%)]" />
        <div className={`${WRAP} grid gap-10 lg:gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] items-center pt-10 sm:pt-16 lg:pt-20 pb-16 lg:pb-24 lg:min-h-[calc(100dvh-4.5rem)]`}>
          <div className="max-w-[40rem]">
            <h1 id="home-title" className="serif text-hero">{t('land.hero_title')}</h1>
            <p className="mt-6 text-[1.075rem] sm:text-[1.15rem] leading-relaxed text-slate max-w-[52ch]">{t('land.hero_lede')}</p>
            <div className="mt-8">{actions()}</div>
            <ul aria-label={t('land.trust_label')} className="mt-10 grid gap-3 text-[0.92rem] text-slate sm:grid-cols-3 sm:gap-5 max-w-[42rem]">
              <li className="flex gap-2.5"><Lock aria-hidden="true" className="size-4 mt-1 flex-none text-teal" />{t('land.trust_local')}</li>
              <li className="flex gap-2.5"><ScanSearch aria-hidden="true" className="size-4 mt-1 flex-none text-teal" />{t('land.trust_source')}</li>
              <li className="flex gap-2.5"><Languages aria-hidden="true" className="size-4 mt-1 flex-none text-teal" />{t('land.trust_lang')}</li>
            </ul>
          </div>
          <HeroScene bill={bill} result={result} />
        </div>
      </section>

      {/* 2 · The problem */}
      <section aria-labelledby="problem-h" className={`${WRAP} py-20 sm:py-28 grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16 items-center`}>
        <Reveal>
          <h2 id="problem-h" className="serif text-[2.25rem] sm:text-[3rem] leading-[1.04] tracking-[-0.015em]">{t('land.problem_title')}</h2>
          <p className="mt-6 text-[1.075rem] leading-relaxed text-slate max-w-[52ch]">{t('land.problem_body')}</p>
        </Reveal>
        <Reveal delay={0.08}><LineAnatomy bill={bill} /></Reveal>
      </section>

      {/* 3 · How it helps */}
      <section aria-labelledby="how-h" className="border-y border-line bg-surface">
        <div className={`${WRAP} py-20 sm:py-24`}>
          <Reveal><h2 id="how-h" className="serif text-[2.25rem] sm:text-[3rem] leading-[1.04] tracking-[-0.015em] max-w-[22ch]">{t('land.how_title')}</h2></Reveal>
          <ol className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {([1, 2, 3, 4] as const).map((n, i) => (
              <li key={n}>
                <Reveal delay={i * 0.06} className="grid gap-3">
                  <span className="flex items-center gap-3" aria-hidden="true">
                    <span className="grid place-items-center size-10 rounded-full bg-sage text-teal num font-semibold">{n}</span>
                    {n < 4 && <span className="hidden lg:block flex-1 h-px bg-line-strong" />}
                  </span>
                  <h3 className="text-card font-semibold">{t(`land.step_${n}`)}</h3>
                  <p className="text-[0.95rem] text-slate max-w-[34ch]">{t(`home.how_${n}`)}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4 · The product, live */}
      <section aria-labelledby="demo-h" className={`${WRAP} py-20 sm:py-28`}>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <Reveal className="max-w-[44rem]">
            <h2 id="demo-h" className="serif text-[2.25rem] sm:text-[3rem] leading-[1.04] tracking-[-0.015em]">{t('land.demo_title')}</h2>
            <p className="mt-5 text-[1.05rem] leading-relaxed text-slate max-w-[60ch]">{t('land.demo_body')}</p>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="surface-raised px-6 py-5 min-w-[16rem]">
              <p aria-live="polite" aria-atomic="true">
                <span className="block text-[0.85rem] font-medium text-slate">{t('home.ask_total')}</span>
                {headline === null ? <span className="block mt-1 text-slate">{t('home.checking')}</span>
                  : <span key={headline} className={`value-change block mt-1 num text-metric font-medium ${headline > 0 ? 'text-amber' : 'text-emerald'}`}>{formatMoney(headline, locale)}</span>}
              </p>
              <p className="mt-2 text-[0.8rem] text-slate max-w-[30ch]">{t('home.ask_total_note')}</p>
            </div>
          </Reveal>
        </div>
        <Reveal delay={0.1} className="mt-10"><LiveTable bill={bill} result={result} qty={qty} setQty={setQty} /></Reveal>
        <p className="mt-3 text-[0.8rem] text-slate">{t('home.lines_caption')}</p>
      </section>

      {/* 5 · What it checks */}
      <section aria-labelledby="checks-h" className="bg-stone/55 border-y border-line">
        <div className={`${WRAP} py-20 sm:py-24 grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16`}>
          <Reveal className="lg:sticky lg:top-28 self-start">
            <h2 id="checks-h" className="serif text-[2.25rem] sm:text-[3rem] leading-[1.04] tracking-[-0.015em]">{t('land.checks_title')}</h2>
            <p className="mt-5 text-[1.05rem] leading-relaxed text-slate-deep max-w-[48ch]">{t('land.checks_body')}</p>
          </Reveal>
          <div className="grid gap-10">
            {CHECK_GROUPS.map((g, gi) => (
              <Reveal key={g.key} delay={gi * 0.05}>
                <h3 className="text-[0.85rem] font-semibold text-teal">{t(g.key)}</h3>
                <ul className="mt-3 surface divide-y divide-line">
                  {g.rules.map((r) => (
                    <li key={r} className="px-5 py-4 grid gap-1.5 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-6">
                      <p className="font-semibold">{t(`rule.${r}`)}</p>
                      <div className="grid gap-2 justify-items-start">
                        <p className="text-[0.95rem] text-slate">{t(`cap.${r}`)}</p>
                        {NOT_LOADED.has(r) && <Status kind="unchecked">{t('land.not_loaded')}</Status>}
                      </div>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6 · Credibility and transparency */}
      <section aria-labelledby="trust-h" className={`${WRAP} py-20 sm:py-28`}>
        <Reveal><h2 id="trust-h" className="serif text-[2.25rem] sm:text-[3rem] leading-[1.04] tracking-[-0.015em] max-w-[20ch]">{t('land.trust_title')}</h2></Reveal>
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          <Reveal className="surface-raised p-6 sm:p-7 grid content-start gap-4">
            <CalendarClock aria-hidden="true" className="size-6 text-teal" />
            <h3 className="text-card font-semibold">{t('land.src_title')}</h3>
            <ul className="grid gap-3 text-[0.95rem] text-slate">
              <li>{t('land.src_hospital', { date: MRF_DATE ? formatDate(MRF_DATE, locale) : '—' })}</li>
              <li>{t('land.src_cms')}</li>
            </ul>
            <Link className="link text-[0.95rem] justify-self-start" href="/about-the-data">{t('home.about_link')}</Link>
          </Reveal>
          <Reveal delay={0.05} className="surface-raised p-6 sm:p-7 grid content-start gap-4">
            <BadgeCheck aria-hidden="true" className="size-6 text-teal" />
            <h3 className="text-card font-semibold">{t('land.eval_title')}</h3>
            <p><span className="num text-metric font-medium tracking-[-0.03em]">{evalReport.passed}/{evalReport.cases}</span> <span className="text-[0.9rem] text-slate">{t('land.eval_metric')}</span></p>
            <p className="text-[0.95rem] text-slate">{t('land.eval_body', { passed: evalReport.passed, cases: evalReport.cases, fp: evalReport.totals.fp, abstain: evalReport.totals.abstain_hit, abstain_total: evalReport.totals.abstain_expected })}</p>
          </Reveal>
          <Reveal delay={0.1} className="surface-raised p-6 sm:p-7 grid content-start gap-4">
            <FileText aria-hidden="true" className="size-6 text-teal" />
            <h3 className="text-card font-semibold">{t('home.limits_title')}</h3>
            <ul className="grid gap-3 text-[0.95rem] text-slate">
              {([1, 2, 3, 4] as const).map((n) => <li key={n}>{t(`home.limit_${n}`)}</li>)}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* 7 · Practical value: the letter */}
      <section aria-labelledby="letter-h" className="bg-surface border-y border-line overflow-hidden">
        <div className={`${WRAP} py-20 sm:py-28 grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16 items-center`}>
          <Reveal>
            <h2 id="letter-h" className="serif text-[2.25rem] sm:text-[3rem] leading-[1.04] tracking-[-0.015em]">{t('land.letter_title')}</h2>
            <p className="mt-5 text-[1.05rem] leading-relaxed text-slate max-w-[50ch]">{t('land.letter_body')}</p>
            <ul className="mt-8 grid gap-4">
              {[{ I: SquarePen, k: 'land.lp_1' }, { I: Printer, k: 'land.lp_2' }, { I: Volume2, k: 'land.lp_3' }].map(({ I, k }) => (
                <li key={k} className="flex items-center gap-3"><span className="grid place-items-center size-9 rounded-[10px] bg-sage text-teal"><I aria-hidden="true" className="size-4.5" /></span>{t(k)}</li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.08}>
            <figure className="relative">
              <div className="surface-editorial !rounded-[16px] px-7 sm:px-10 pt-8 sm:pt-10 h-[30rem] sm:h-[34rem] overflow-hidden rotate-[0.6deg] shadow-[var(--shadow-floating)] [mask-image:linear-gradient(180deg,#000_70%,transparent)]">
                <p className="whitespace-pre-wrap text-[0.86rem] sm:text-[0.92rem] leading-[1.65] text-charcoal/90">{letter}</p>
              </div>
              <figcaption className="mt-4 text-[0.8rem] text-slate">{t('land.letter_caption')}</figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      {/* 8 · Call to action */}
      <section aria-labelledby="final-h" className={`${WRAP} py-16 sm:py-24`}>
        <Reveal className="relative overflow-hidden rounded-[22px] bg-teal-ink text-white px-6 py-14 sm:px-14 sm:py-20 grain">
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_85%_10%,rgb(40_103_93/0.9),rgb(18_58_52/0)_70%)]" />
          <h2 id="final-h" className="serif text-[2.25rem] sm:text-[3.4rem] leading-[1.03] tracking-[-0.015em] max-w-[20ch]">{t('land.final_title')}</h2>
          <p className="mt-5 text-[1.02rem] text-white/75 max-w-[54ch]">{t('home.privacy')}</p>
          <div className="mt-9">{actions(true)}</div>
          <p className="mt-6 text-[0.9rem]"><Link className="text-white/85 underline underline-offset-4 decoration-white/40 hover:decoration-white" href="/upload#samples">{t('home.more_samples')}</Link></p>
        </Reveal>
      </section>
    </>
  );
}
