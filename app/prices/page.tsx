'use client';
import Link from 'next/link';
import { useDeferredValue, useId, useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Search, X } from 'lucide-react';
import { fromHptDrugUnit, formatMeasure } from '@/lib/data/units';
import { formatDate, formatMoney } from '@/lib/i18n';
import { searchPrices, MIN_QUERY } from '@/lib/prices';
import { useSnapshot } from '@/lib/ui/analysis';
import { useT, useWorksheet } from '@/lib/ui/store';
import { PageHeader, WRAP } from '@/components/ui';

const EXAMPLES = ['J0780', 'ondansetron', 'J1200'];
const ROWS_SHOWN = 4;

export default function PricesPage() {
  const t = useT();
  const { state } = useWorksheet();
  const snapshot = useSnapshot();
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);
  const inputId = useId();
  const hintId = useId();
  const found = useMemo(() => (snapshot ? searchPrices(snapshot.hospital_items, deferred) : null), [snapshot, deferred]);
  const source = snapshot?.sources.find((s) => s.family === 'HOSPITAL_MRF');
  const asked = deferred.trim().length >= MIN_QUERY;
  const nf = new Intl.NumberFormat(state.locale === 'es' ? 'es-US' : 'en-US');
  const money = (c: number | null) => (c === null ? t('price.not_listed') : formatMoney(c, state.locale));

  return (
    <div className={WRAP}>
      <PageHeader title={t('price.title')} lede={t('price.lede')} />

      <div className="max-w-[46rem]">
        <label htmlFor={inputId} className="block font-semibold">{t('price.label')}</label>
        <div className="relative mt-2">
          <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 size-5 text-slate" />
          <input id={inputId} type="search" inputMode="search" autoComplete="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="search"
            aria-describedby={hintId} value={query} onChange={(e) => setQuery(e.target.value)}
            className="field !min-h-14 !pl-12 !pr-14 !text-[1.1rem] [&::-webkit-search-cancel-button]:hidden" />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label={t('price.clear')}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 grid place-items-center size-11 rounded-[10px] text-slate hover:text-charcoal hover:bg-stone/70 cursor-pointer transition-colors duration-150">
              <X aria-hidden="true" className="size-5" />
            </button>
          )}
        </div>
        <p id={hintId} className="mt-2 text-[0.88rem] text-slate">{t('price.hint')}</p>
        <p className="mt-4 flex flex-wrap items-center gap-2 text-[0.92rem]">
          <span className="text-slate">{t('price.examples')}</span>
          {EXAMPLES.map((e) => (
            <button key={e} type="button" onClick={() => setQuery(e)}
              className="min-h-11 px-3.5 rounded-full border border-line-strong bg-surface font-medium cursor-pointer transition-colors duration-150 hover:border-teal hover:text-teal-deep">{e}</button>
          ))}
        </p>
      </div>

      <p role="status" className="mt-8 min-h-6 text-[0.95rem] text-slate">
        {!snapshot ? t('price.loading')
          : !asked || !found ? ''
          : found.codes === 0 ? t('price.none', { q: deferred.trim() })
          : found.codes > found.groups.length ? t('price.more', { shown: found.groups.length, count: found.codes })
          : t('price.count', { count: found.codes })}
      </p>

      {found && found.groups.length > 0 && (
        <ol className="mt-4 grid gap-5 max-w-[60rem] list-none">
          {found.groups.map((g) => (
            <li key={g.code} className="surface overflow-hidden rise">
              <h2 className="px-5 sm:px-6 py-3.5 bg-porcelain border-b border-line text-[1.02rem] font-semibold">
                <span className="code text-teal-deep">{t('price.code', { code: g.code })}</span>
              </h2>
              <ul className="divide-y divide-line list-none">
                {g.rows.slice(0, ROWS_SHOWN).map((r, i) => (
                  <li key={i} className="px-5 sm:px-6 py-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-start md:gap-8">
                    <div className="min-w-0">
                      <p className="font-medium [overflow-wrap:anywhere]">{r.description}</p>
                      <p className="mt-1 flex flex-wrap gap-x-5 text-[0.84rem] text-slate num">
                        {r.drug_unit && <span>{t('price.col_unit')}: {formatMeasure(fromHptDrugUnit(r.drug_unit, r.drug_unit_type)) || `${Number(r.drug_unit)} ${r.drug_unit_type ?? ''}`}</span>}
                        <span>{t('price.col_rows')}: {r.source_lines.map((n) => nf.format(n)).join(', ')}</span>
                      </p>
                    </div>
                    <dl className="grid grid-cols-2 gap-x-8 gap-y-1 num md:text-right">
                      <div><dt className="text-[0.8rem] text-slate">{t('price.col_gross')}</dt><dd className="text-[1.2rem] font-bold">{money(r.gross_cents)}</dd></div>
                      <div><dt className="text-[0.8rem] text-slate">{t('price.col_cash')}</dt><dd className="text-[1.2rem] font-bold text-teal-deep">{money(r.cash_cents)}</dd></div>
                    </dl>
                  </li>
                ))}
              </ul>
              {g.rows.length > ROWS_SHOWN && <p className="px-5 sm:px-6 py-3 border-t border-line text-[0.86rem] text-slate">{t('price.rows_more', { count: g.rows.length - ROWS_SHOWN })}</p>}
            </li>
          ))}
        </ol>
      )}

      {source && (
        <p className="mt-6 text-[0.88rem] text-slate max-w-[60rem] [overflow-wrap:anywhere]">
          {t('price.source', { title: source.title, date: source.effective_start ? formatDate(source.effective_start, state.locale) : '' })}{' '}
          {source.page_url && <a className="link inline-flex items-center gap-1" href={source.page_url} target="_blank" rel="noopener noreferrer">{t('about.source_page')}<ArrowUpRight aria-hidden="true" className="size-3.5" /><span className="sr-only"> {t('app.new_tab')}</span></a>}
        </p>
      )}

      <div className="mt-14 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14 items-start max-w-[60rem]">
        <section aria-labelledby="price-notes-h">
          <h2 id="price-notes-h" className="text-[1.25rem] font-semibold tracking-[-0.01em]">{t('price.note_title')}</h2>
          <ul className="mt-4 grid gap-3 text-[0.97rem] leading-relaxed list-none">
            {[1, 2, 3].map((n) => <li key={n} className="pl-4 border-l-2 border-line-strong">{t(`price.note_${n}`)}</li>)}
          </ul>
        </section>
        <aside className="rounded-[14px] bg-sage p-6">
          <p className="font-semibold text-teal-ink">{t('price.cta_title')}</p>
          <p className="mt-1.5 text-[0.95rem] text-teal-ink/85">{t('price.cta_body')}</p>
          <Link href="/upload" className="btn btn-primary mt-4">{t('req.next_cta')}<ArrowRight aria-hidden="true" /></Link>
        </aside>
      </div>
    </div>
  );
}
