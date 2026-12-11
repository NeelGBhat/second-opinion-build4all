'use client';
import Link from 'next/link';
import { FileSearch } from 'lucide-react';
import { useT } from '@/lib/ui/store';
import { WRAP } from './ui';

/** Shown on deep links when nothing is loaded (state lives only in this tab's memory). */
export function EmptyState() {
  const t = useT();
  return (
    <div className={WRAP}>
      <div className="mt-12 sm:mt-20 max-w-[40rem] surface-editorial grain p-7 sm:p-10">
        <span className="grid place-items-center size-12 rounded-full bg-sage text-teal"><FileSearch aria-hidden="true" className="size-6" /></span>
        <h1 className="serif text-page mt-5">{t('empty.title')}</h1>
        <p className="mt-3 text-[1.0625rem] text-slate">{t('empty.body')}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/upload#samples" className="btn btn-primary">{t('home.cta_sample')}</Link>
          <Link href="/upload#document" className="btn btn-secondary">{t('home.cta_document')}</Link>
        </div>
      </div>
    </div>
  );
}
