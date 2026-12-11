'use client';
import manifest from '@/data/seed/manifest.json';
import coverage from '@/data/seed/coverage.json';
import evalReport from '@/reports/eval/latest.json';
import { formatDate } from '@/lib/i18n';
import { useT, useWorksheet } from '@/lib/ui/store';

export default function AboutTheData() {
  const t = useT();
  const { state } = useWorksheet();
  const n = (x: number) => new Intl.NumberFormat(state.locale === 'es' ? 'es-US' : 'en-US').format(x);
  const d = (x: string | null) => (x ? formatDate(x, state.locale) : t('about.open_ended'));
  const ps = coverage.per_source;
  return (
    <article className="sheet px-5 py-8 sm:px-10 sm:py-10"><div className="max-w-[72ch]">
      <h1 className="display text-title">{t('about.title')}</h1>
      <p className="mt-3 text-lg">{t('about.lede')}</p>

      <h2 className="display text-[1.6rem] leading-tight mt-10">{t('about.modes_title')}</h2>
      <dl className="mt-3 grid gap-3">
        {(['sample', 'upload', 'manual', 'server'] as const).map((k) => (
          <div key={k}><dt className="font-semibold">{t(`about.mode_${k}`)}</dt><dd className="mt-0.5">{t(`about.mode_${k}_body`)}</dd></div>
        ))}
      </dl>

      <h2 className="display text-[1.6rem] leading-tight mt-10">{t('about.sources_title')}</h2>
      <p className="mt-2 text-graphite">{t('about.sources_note', { manifest: manifest.manifest_id })}</p>
      <ul className="mt-4 grid grid-cols-1 gap-5">
        {manifest.sources.map((s) => (
          <li key={s.id} className="border-t-2 border-ink pt-3">
            <p className="font-semibold">{t(`family.${s.family}`)}</p>
            <p className="text-sm mt-1">{t(`family.${s.family}.what`)}</p>
            <p className="text-sm text-graphite mt-1 num">{t('about.effective', { from: s.effective_start, to: null })} {s.effective_end ? `– ${d(s.effective_end)}` : ''} · {t('about.retrieved', { date: s.retrieved_utc.slice(0, 10) })}</p>
            <p className="text-sm text-graphite mt-1 [overflow-wrap:anywhere]">{s.version}</p>
            <p className="text-sm mt-1"><a className="link break-all" href={s.page_url} target="_blank" rel="noopener noreferrer">{t('about.source_page')}</a></p>
          </li>
        ))}
      </ul>

      <h2 className="display text-[1.6rem] leading-tight mt-10">{t('about.coverage_title')}</h2>
      <ul className="mt-3 grid gap-2 list-disc pl-5 num">
        <li>{t('about.cov_hospital', { raw: n(ps.hospital_mrf.raw_records), items: n(ps.hospital_mrf.items_exported_public), codes: n(ps.hospital_mrf.distinct_public_codes) })}</li>
        <li>{t('about.cov_asp', { rows: n(ps.asp.level2_rows_for_public_codes) })}</li>
        <li>{t('about.cov_mue', { rows: n(ps.mue.level2_rows_for_public_codes) })}</li>
        <li>{t('about.cov_gate', { count: coverage.gate.distinct_codes_meeting_gate, threshold: coverage.gate.threshold })}</li>
      </ul>

      <h2 className="display text-[1.6rem] leading-tight mt-10">{t('about.missing_title')}</h2>
      <ul className="mt-3 grid gap-2 list-disc pl-5">
        <li>{t('about.missing_cpt')}</li><li>{t('about.missing_opps')}</li><li>{t('about.missing_ptp')}</li><li>{t('about.missing_hospitals')}</li>
      </ul>

      <h2 className="display text-[1.6rem] leading-tight mt-10">{t('about.eval_title')}</h2>
      <p className="mt-2">{t('about.eval_body', { cases: evalReport.cases, passed: evalReport.passed, tp: evalReport.totals.tp, fp: evalReport.totals.fp, fn: evalReport.totals.fn, clean: evalReport.clean_cases, abstain: evalReport.totals.abstain_hit, abstain_total: evalReport.totals.abstain_expected })}</p>
      <p className="mt-2 text-sm text-graphite">{t('about.eval_caveat')}</p>

      <h2 className="display text-[1.6rem] leading-tight mt-10">{t('about.limits_title')}</h2>
      <ul className="mt-3 grid gap-2 list-disc pl-5">
        <li>{t('about.limit_1')}</li><li>{t('about.limit_2')}</li><li>{t('about.limit_3')}</li><li>{t('about.limit_4')}</li>
      </ul>
    </div></article>
  );
}
