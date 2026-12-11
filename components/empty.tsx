'use client';
import Link from 'next/link';
import { useT } from '@/lib/ui/store';

/** Shown on deep links when nothing is loaded (state lives only in this tab's memory). */
export function EmptyState() {
  const t = useT();
  return (
    <div className="max-w-[60ch] pt-6">
      <h1 className="font-serif text-display font-semibold">{t('empty.title')}</h1>
      <p className="mt-3 text-lg">{t('empty.body')}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/upload#samples" className="btn btn-primary">{t('home.cta_sample')}</Link>
        <Link href="/upload#document" className="btn btn-secondary">{t('home.cta_document')}</Link>
      </div>
    </div>
  );
}
