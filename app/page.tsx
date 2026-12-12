'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ArrowRight, FileQuestion, Hospital, Lock, Printer, ScanSearch, Search, SquarePen, Volume2 } from 'lucide-react';
import manifest from '@/data/seed/manifest.json';
import evalReport from '@/reports/eval/latest.json';
import { analyze } from '@/lib/engine';
import { applyConfirmations } from '@/lib/confirm/apply';
import { formatDate, formatMoney } from '@/lib/i18n';
import { buildLetter } from '@/lib/letter';
import { SAMPLE_CONTEXT, SAMPLE_META, sampleDraft } from '@/lib/samples';
import type { Bill } from '@/lib/schema/bill';
import { useSnapshot } from '@/lib/ui/analysis';
import { UNKNOWN_CONTEXT, useT, useWorksheet } from '@/lib/ui/store';
import { DEMO_LINE, EvalGrid, HeroScene, LineAnatomy, LiveTable, StepsTrack } from '@/components/landing';
import { BeforeYouCall } from '@/components/next-steps';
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
const KFF_DEBT = 'https://www.kff.org/health-costs/issue-brief/kff-health-care-debt-survey/';
const ECFR_180 = 'https://www.ecfr.gov/current/title-45/subtitle-A/subchapter-E/part-180';
const H2 = 'display text-[2.1rem] sm:text-[2.75rem] leading-[1.06]';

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
      <button type="button" className={`btn btn-lg ${dark ? 'btn-light' : 'btn-primary'}`} onClick={openSample}>{t('home.open_sample')}</button>
      <Link href="/upload#document" className={`btn btn-lg ${dark ? 'btn-ghost-light' : 'btn-secondary'}`}>{t('land.cta_own')}</Link>
    </div>
  );

  return (
    <>
      <section aria-labelledby="home-title" className="relative overflow-hidden bg-[linear-gradient(180deg,#fff_0%,#fff_55%,var(--color-porcelain)_100%)] border-b border-line">
        <div className={`${WRAP} grid gap-10 lg:gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] items-center pt-10 sm:pt-16 lg:pt-20 pb-16 lg:pb-24 lg:min-h-[calc(100dvh-4.5rem)]`}>
          <div className="max-w-[40rem]">
            <h1 id="home-title" className="display text-hero max-w-[14ch]">{t('land.hero_title')}</h1>
            <p className="mt-6 text-[1.075rem] sm:text-[1.15rem] leading-relaxed text-slate max-w-[52ch]">{t('land.hero_lede')}</p>
            <div className="mt-8">{actions()}</div>
            <ul aria-label={t('land.trust_label')} className="mt-10 grid gap-2.5 text-[0.95rem] text-slate-deep max-w-[40rem]">
              <li className="flex gap-2.5"><Lock aria-hidden="true" className="size-4 mt-1 flex-none text-teal" />{t('land.trust_local')}</li>
              <li className="flex gap-2.5"><ScanSearch aria-hidden="true" className="size-4 mt-1 flex-none text-teal" />{t('land.trust_source')}</li>
              <li className="flex gap-2.5"><Hospital aria-hidden="true" className="size-4 mt-1 flex-none text-teal" />{t('land.trust_scope')}</li>
            </ul>
          </div>
          <HeroScene bill={bill} result={result} />
        </div>
      </section>

      <section aria-labelledby="impact-h" className={`${WRAP} pt-20 sm:pt-28`}>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16 lg:items-end">
          <h2 id="impact-h" className={`${H2} max-w-[22ch]`}>{t('land.impact_title')}</h2>
          <p className="text-[1.06rem] leading-relaxed text-slate max-w-[50ch]">{t('land.impact_lede')}</p>
        </div>
        <dl className="mt-12 grid gap-x-10 gap-y-10 md:grid-cols-3">
          {([
            { n: 1, href: KFF_DEBT },
            { n: 2, href: ECFR_180 },
            { n: 3, href: '/about-the-data' },
          ] as const).map(({ n, href }) => (
            <div key={n} className="grid content-start gap-3 border-t-2 border-teal pt-5">
              <dt className="num text-[2.9rem] sm:text-[3.4rem] font-bold leading-none tracking-[-0.04em] text-teal-deep">{t(`land.impact_${n}_fig`)}</dt>
              <dd className="grid gap-3">
                <p className="text-[1rem] leading-relaxed max-w-[34ch]">{t(`land.impact_${n}`)}</p>
                <p className="text-[0.84rem] text-slate">
                  {t('land.source')}:{' '}
                  {href.startsWith('/') ? <Link className="link" href={href}>{t(`land.impact_${n}_src`, { date: MRF_DATE ? formatDate(MRF_DATE, locale) : '—' })}</Link>
                    : <a className="link" href={href} target="_blank" rel="noopener noreferrer">{t(`land.impact_${n}_src`)}<span className="sr-only"> {t('app.new_tab')}</span></a>}
                </p>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-8 text-[0.86rem] text-slate">{t('land.impact_note')}</p>
      </section>

      <section aria-labelledby="problem-h" className={`${WRAP} py-20 sm:py-28 grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16 items-center`}>
        <div>
          <h2 id="problem-h" className={`${H2}`}>{t('land.problem_title')}</h2>
          <p className="mt-6 text-[1.075rem] leading-relaxed text-slate max-w-[52ch]">{t('land.problem_body')}</p>
        </div>
        <LineAnatomy bill={bill} />
      </section>

      <section aria-labelledby="how-h" className="border-y border-line bg-surface">
        <div className={`${WRAP} py-20 sm:py-24`}>
          <h2 id="how-h" className={`${H2} max-w-[22ch]`}>{t('land.how_title')}</h2>
          <StepsTrack />
        </div>
      </section>

      <section aria-labelledby="demo-h" className={`${WRAP} py-20 sm:py-28`}>
        <div className="max-w-[46rem]">
          <h2 id="demo-h" className={`${H2}`}>{t('land.demo_title')}</h2>
          <p className="mt-5 text-[1.05rem] leading-relaxed text-slate max-w-[60ch]">{t('land.demo_body')}</p>
        </div>
        <div className="mt-10 grid gap-6 xl:grid-cols-[minmax(0,1fr)_16.5rem] xl:items-start">
          <div className="surface-raised px-6 py-5 xl:order-2 xl:sticky xl:top-24">
            <p aria-live="polite" aria-atomic="true">
              <span className="block text-[0.86rem] font-semibold text-slate">{t('home.ask_total')}</span>
              {headline === null ? <span className="block mt-1 text-slate">{t('home.checking')}</span>
                : <span className={`block mt-1 num text-[2.4rem] leading-none tracking-[-0.03em] font-bold transition-colors duration-500 ${headline > 0 ? 'text-amber' : 'text-emerald'}`}><span key={headline} className="flash inline-block rounded-[8px] px-1 -mx-1">{formatMoney(headline, locale)}</span></span>}
            </p>
            <p className="mt-2 text-[0.82rem] text-slate max-w-[30ch]">{t('home.ask_total_note')}</p>
          </div>
          <div className="min-w-0 xl:order-1">
            <LiveTable bill={bill} result={result} qty={qty} setQty={setQty} />
            <p className="mt-3 text-[0.82rem] text-slate">{t('home.lines_caption')}</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="who-h" className="bg-surface border-t border-line">
        <div className={`${WRAP} py-20 sm:py-24`}>
          <h2 id="who-h" className={H2}>{t('land.who_title')}</h2>
          <ul className="mt-10 grid gap-px overflow-hidden rounded-[16px] border border-line bg-line sm:grid-cols-2">
            {([1, 2, 3, 4] as const).map((n) => (
              <li key={n} className="bg-surface px-6 py-6 sm:px-8 sm:py-7">
                <h3 className="text-card font-semibold">{t(`land.who_${n}_t`)}</h3>
                <p className="mt-2 text-[0.98rem] leading-relaxed text-slate max-w-[48ch]">{t(`land.who_${n}`)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="checks-h" className="bg-stone/55 border-y border-line">
        <div className={`${WRAP} py-20 sm:py-24 grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16`}>
          <div className="lg:sticky lg:top-28 self-start">
            <h2 id="checks-h" className={`${H2}`}>{t('land.checks_title')}</h2>
            <p className="mt-5 text-[1.05rem] leading-relaxed text-slate-deep max-w-[48ch]">{t('land.checks_body')}</p>
          </div>
          <div className="grid gap-10">
            {CHECK_GROUPS.map((g) => (
              <div key={g.key}>
                <h3 className="text-[0.85rem] font-semibold text-teal">{t(g.key)}</h3>
                <ul className="mt-3 surface divide-y divide-line">
                  {g.rules.map((r) => (
                    <li key={r} className="px-5 py-4 grid gap-1.5 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-6 transition-colors duration-200 hover:bg-porcelain/80">
                      <p className="font-semibold">{t(`rule.${r}`)}</p>
                      <div className="grid gap-2 justify-items-start">
                        <p className="text-[0.95rem] text-slate">{t(`cap.${r}`)}</p>
                        {NOT_LOADED.has(r) && <Status kind="unchecked">{t('land.not_loaded')}</Status>}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="trust-h" className={`${WRAP} py-20 sm:py-28`}>
        <h2 id="trust-h" className={`${H2} max-w-[20ch]`}>{t('land.trust_title')}</h2>
        <div className="mt-12 grid gap-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-20">
          <div className="grid content-start gap-5">
            <h3 className="text-card font-semibold">{t('land.eval_title')}</h3>
            <p className="flex items-baseline gap-3"><span className="num text-metric font-semibold tracking-[-0.03em]">{evalReport.passed}/{evalReport.cases}</span><span className="text-[0.95rem] text-slate">{t('land.eval_metric')}</span></p>
            <EvalGrid label={t('land.eval_metric')} rows={evalReport.rows.map((r) => ({ id: r.id, title: r.title, pass: r.pass }))} />
            <p className="text-[0.96rem] text-slate max-w-[56ch]">{t('land.eval_body', { passed: evalReport.passed, cases: evalReport.cases, fp: evalReport.totals.fp, abstain: evalReport.totals.abstain_hit, abstain_total: evalReport.totals.abstain_expected })}</p>
          </div>
          <div className="grid content-start gap-12">
            <div className="grid gap-3">
              <h3 className="text-card font-semibold">{t('land.src_title')}</h3>
              <ul className="grid gap-2.5 text-[0.96rem] text-slate list-disc pl-5 marker:text-teal">
                <li>{t('land.src_hospital', { date: MRF_DATE ? formatDate(MRF_DATE, locale) : '—' })}</li>
                <li>{t('land.src_cms')}</li>
              </ul>
              <Link className="link text-[0.96rem] justify-self-start" href="/about-the-data">{t('home.about_link')}</Link>
            </div>
            <div className="grid gap-3">
              <h3 className="text-card font-semibold">{t('home.limits_title')}</h3>
              <ul className="grid gap-2.5 text-[0.96rem] text-slate list-disc pl-5 marker:text-teal">
                {([1, 2, 3, 4] as const).map((n) => <li key={n}>{t(`home.limit_${n}`)}</li>)}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="letter-h" className="bg-surface border-y border-line overflow-hidden">
        <div className={`${WRAP} py-20 sm:py-28 grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16 items-center`}>
          <div>
            <h2 id="letter-h" className={`${H2}`}>{t('land.letter_title')}</h2>
            <p className="mt-5 text-[1.05rem] leading-relaxed text-slate max-w-[50ch]">{t('land.letter_body')}</p>
            <ul className="mt-8 grid gap-4">
              {[{ I: SquarePen, k: 'land.lp_1' }, { I: Printer, k: 'land.lp_2' }, { I: Volume2, k: 'land.lp_3' }].map(({ I, k }) => (
                <li key={k} className="flex items-center gap-3"><I aria-hidden="true" className="size-5 text-teal flex-none" />{t(k)}</li>
              ))}
            </ul>
          </div>
          <figure className="relative">
            <div className="paper !rounded-[16px] px-7 sm:px-10 pt-8 sm:pt-10 h-[30rem] sm:h-[34rem] overflow-hidden [mask-image:linear-gradient(180deg,#000_72%,transparent)]">
              <p className="whitespace-pre-wrap text-[0.88rem] sm:text-[0.94rem] leading-[1.65] text-charcoal/90">{letter}</p>
            </div>
            <figcaption className="mt-4 text-[0.82rem] text-slate">{t('land.letter_caption')}</figcaption>
          </figure>
        </div>
      </section>

      <section aria-labelledby="more-h" className={`${WRAP} pt-20 sm:pt-28`}>
        <h2 id="more-h" className={`${H2} max-w-[18ch]`}>{t('more.title')}</h2>
        <ul className="mt-9 grid gap-px overflow-hidden rounded-[16px] border border-line bg-line md:grid-cols-2 list-none">
          {[{ href: '/prices', I: Search, k: 'prices' }, { href: '/request', I: FileQuestion, k: 'request' }].map(({ href, I, k }) => (
            <li key={k} className="bg-surface">
              <Link href={href} className="group flex h-full items-start gap-4 p-6 sm:p-8 transition-colors duration-150 hover:bg-porcelain">
                <I aria-hidden="true" className="size-6 mt-0.5 flex-none text-teal" />
                <span className="flex-1">
                  <span className="block text-[1.2rem] font-semibold tracking-[-0.01em]">{t(`more.${k}_t`)}</span>
                  <span className="mt-1.5 block text-slate leading-relaxed">{t(`more.${k}`)}</span>
                </span>
                <ArrowRight aria-hidden="true" className="size-5 mt-1 flex-none text-slate transition-transform duration-200 group-hover:translate-x-1 group-hover:text-teal" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className={`${WRAP} pt-20 sm:pt-24`}>
        <BeforeYouCall className="max-w-[52rem]" />
      </div>

      <section aria-labelledby="final-h" className={`${WRAP} py-16 sm:py-24`}>
        <div className="relative isolate overflow-hidden rounded-[22px] bg-teal-ink text-white px-6 py-14 sm:px-14 sm:py-20 lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-12 lg:items-center">
          <div>
          <h2 id="final-h" className="display text-[2.25rem] sm:text-[3.1rem] leading-[1.05] max-w-[20ch]">{t('land.final_title')}</h2>
          <p className="mt-5 text-[1.02rem] text-white/75 max-w-[54ch]">{t('home.privacy')}</p>
          <div className="mt-9">{actions(true)}</div>
          <p className="mt-6 text-[0.92rem]"><Link className="text-white/85 underline underline-offset-4 decoration-white/40 hover:decoration-white" href="/upload#samples">{t('home.more_samples')}</Link></p>
          </div>
          <Image src={SAMPLE_META.A.png} alt="" width={1020} height={1320} sizes="15rem"
            className="hidden lg:block w-full h-auto rounded-[4px] bg-white rotate-[2deg] shadow-[0_24px_48px_-20px_rgb(0_0_0/0.55)]" />
        </div>
      </section>
    </>
  );
}
