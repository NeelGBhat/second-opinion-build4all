'use client';
import manifest from '@/data/seed/manifest.json';
import coverage from '@/data/seed/coverage.json';
import evalReport from '@/reports/eval/latest.json';
import { formatDate } from '@/lib/i18n';
import { useT, useWorksheet } from '@/lib/ui/store';
import { ArrowUpRight, Database } from 'lucide-react';
import { PageHeader, SectionTitle, StatusIcon, WRAP } from '@/components/ui';

const SECTIONS = ['modes', 'sources', 'coverage', 'missing', 'eval', 'limits'] as const;

export default function AboutTheData() {
  const t = useT();
  const { state } = useWorksheet();
  const n = (x: number) => new Intl.NumberFormat(state.locale === 'es' ? 'es-US' : 'en-US').format(x);
  const d = (x: string | null) => (x ? formatDate(x, state.locale) : t('about.open_ended'));
  const ps = coverage.per_source;
  return (
    <article className={WRAP}>
      <PageHeader title={t('about.title')} lede={t('about.lede')} />
      <div className="grid gap-12 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16 items-start">
        <nav aria-label={t('about.title')} className="hidden lg:block sticky top-24">
          <ol className="grid gap-1 text-[0.9rem] border-l border-line">
            {SECTIONS.map((k) => <li key={k}><a href={`#${k}`} className="block -ml-px border-l border-transparent pl-4 py-1.5 text-slate hover:text-charcoal hover:border-teal transition-colors duration-150">{t(`about.${k}_title`)}</a></li>)}
          </ol>
        </nav>
        <div className="grid gap-14 max-w-[46rem] min-w-0">
          <section id="modes" aria-labelledby="modes-h" className="scroll-mt-24">
            <SectionTitle id="modes-h">{t('about.modes_title')}</SectionTitle>
            <dl className="mt-5 surface divide-y divide-line">
              {(['sample', 'upload', 'manual', 'server'] as const).map((k) => (
                <div key={k} className="px-5 py-4"><dt className="font-semibold">{t(`about.mode_${k}`)}</dt><dd className="mt-1 text-[0.95rem] text-slate">{t(`about.mode_${k}_body`)}</dd></div>
              ))}
            </dl>
          </section>

          <section id="sources" aria-labelledby="sources-h" className="scroll-mt-24">
            <SectionTitle id="sources-h" note={t('about.sources_note', { manifest: manifest.manifest_id })}>{t('about.sources_title')}</SectionTitle>
            <ul className="mt-5 grid gap-4">
              {manifest.sources.map((s) => (
                <li key={s.id} className="surface p-5 grid gap-1.5 [overflow-wrap:anywhere]">
                  <p className="flex items-center gap-2 font-semibold"><Database aria-hidden="true" className="size-4 text-teal flex-none" />{t(`family.${s.family}`)}</p>
                  <p className="text-[0.95rem]">{t(`family.${s.family}.what`)}</p>
                  <p className="text-[0.85rem] text-slate num">{t('about.effective', { from: s.effective_start, to: null })} {s.effective_end ? `– ${d(s.effective_end)}` : ''} · {t('about.retrieved', { date: s.retrieved_utc.slice(0, 10) })}</p>
                  <p className="text-[0.85rem] text-slate">{s.version}</p>
                  <p className="text-[0.9rem]"><a className="link inline-flex items-center gap-1" href={s.page_url} target="_blank" rel="noopener noreferrer">{t('about.source_page')}<ArrowUpRight aria-hidden="true" className="size-3.5" /></a></p>
                </li>
              ))}
            </ul>
          </section>

          <section id="coverage" aria-labelledby="coverage-h" className="scroll-mt-24">
            <SectionTitle id="coverage-h">{t('about.coverage_title')}</SectionTitle>
            <ul className="mt-5 grid gap-3 num">
              {[t('about.cov_hospital', { raw: n(ps.hospital_mrf.raw_records), items: n(ps.hospital_mrf.items_exported_public), codes: n(ps.hospital_mrf.distinct_public_codes) }),
                t('about.cov_asp', { rows: n(ps.asp.level2_rows_for_public_codes) }), t('about.cov_mue', { rows: n(ps.mue.level2_rows_for_public_codes) }),
                t('about.cov_gate', { count: coverage.gate.distinct_codes_meeting_gate, threshold: coverage.gate.threshold })].map((x, i) => (
                <li key={i} className="flex gap-3"><StatusIcon kind="ok" className="size-5 mt-0.5" /><span>{x}</span></li>
              ))}
            </ul>
          </section>

          <section id="missing" aria-labelledby="missing-h" className="scroll-mt-24">
            <SectionTitle id="missing-h">{t('about.missing_title')}</SectionTitle>
            <ul className="mt-5 grid gap-3">
              {(['cpt', 'opps', 'ptp', 'hospitals'] as const).map((k) => <li key={k} className="flex gap-3"><StatusIcon kind="unchecked" className="size-5 mt-0.5" /><span>{t(`about.missing_${k}`)}</span></li>)}
            </ul>
          </section>

          <section id="eval" aria-labelledby="eval-h" className="scroll-mt-24">
            <SectionTitle id="eval-h">{t('about.eval_title')}</SectionTitle>
            <div className="mt-5 surface-raised p-6 grid gap-3">
              <p className="num text-metric font-medium tracking-[-0.03em]">{evalReport.passed}/{evalReport.cases}</p>
              <p>{t('about.eval_body', { cases: evalReport.cases, passed: evalReport.passed, tp: evalReport.totals.tp, fp: evalReport.totals.fp, fn: evalReport.totals.fn, clean: evalReport.clean_cases, abstain: evalReport.totals.abstain_hit, abstain_total: evalReport.totals.abstain_expected })}</p>
              <p className="text-[0.88rem] text-slate">{t('about.eval_caveat')}</p>
            </div>
          </section>

          <section id="limits" aria-labelledby="limits-h" className="scroll-mt-24">
            <SectionTitle id="limits-h">{t('about.limits_title')}</SectionTitle>
            <ul className="mt-5 grid gap-3">
              {([1, 2, 3, 4] as const).map((k) => <li key={k} className="flex gap-3"><StatusIcon kind="info" className="size-5 mt-0.5" /><span>{t(`about.limit_${k}`)}</span></li>)}
            </ul>
          </section>
        </div>
      </div>
    </article>
  );
}
