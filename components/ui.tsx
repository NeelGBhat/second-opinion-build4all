import type { ReactNode } from 'react';
import { ChevronDown, CircleAlert, CircleCheck, CircleDashed, CircleHelp, Info } from 'lucide-react';

/** The page column every app screen shares. */
export const WRAP = 'mx-auto w-full max-w-[76rem] px-5 sm:px-8';

export type StatusKind = 'ok' | 'ask' | 'unchecked' | 'error' | 'info';
const ICON = { ok: CircleCheck, ask: CircleHelp, unchecked: CircleDashed, error: CircleAlert, info: Info } as const;

/** A status is always a word and an icon on a tint, so meaning never rests on colour alone. */
export function Status({ kind, children, className = '' }: { kind: StatusKind; children: ReactNode; className?: string }) {
  const I = ICON[kind];
  return <span className={`status status-${kind} ${className}`}><I aria-hidden="true" strokeWidth={2.2} />{children}</span>;
}

export function StatusIcon({ kind, className = 'size-5' }: { kind: StatusKind; className?: string }) {
  const I = ICON[kind];
  const color = { ok: 'text-emerald', ask: 'text-amber', unchecked: 'text-slate', error: 'text-clinical', info: 'text-teal' }[kind];
  return <I aria-hidden="true" strokeWidth={2} className={`${className} ${color} flex-none`} />;
}

/** Where am I · what matters · what next: every app page opens with this. */
export function PageHeader({ step, title, lede, aside, titleId }: { step?: string; title: ReactNode; lede?: ReactNode; aside?: ReactNode; titleId?: string }) {
  return (
    <header className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end pt-8 sm:pt-12 pb-8">
      <div className="max-w-[46rem]">
        {step && <p className="text-sm font-medium text-teal">{step}</p>}
        <h1 id={titleId} className={`serif text-page ${step ? 'mt-2' : ''}`}>{title}</h1>
        {lede && <p className="mt-3 text-[1.0625rem] text-slate max-w-[62ch]">{lede}</p>}
      </div>
      {aside}
    </header>
  );
}

export function SectionTitle({ id, children, note, right }: { id?: string; children: ReactNode; note?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div className="max-w-[62ch]">
        <h2 id={id} className="text-[1.375rem] sm:text-[1.5rem] font-semibold tracking-[-0.015em] leading-tight">{children}</h2>
        {note && <p className="mt-1.5 text-[0.95rem] text-slate">{note}</p>}
      </div>
      {right}
    </div>
  );
}

/** Summary row for <details>: label left, chevron right; 44px target. */
export function DisclosureSummary({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <summary className={`flex items-center gap-2 min-h-11 cursor-pointer select-none rounded-[10px] ${className}`}>
      <span className="flex-1">{children}</span>
      <ChevronDown aria-hidden="true" className="chev size-5 text-slate" />
    </summary>
  );
}

/** Logo: two overlapping lenses — the first look and the second. */
export function LogoMark({ className = 'size-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <circle cx="12.5" cy="16" r="8.5" fill="none" stroke="currentColor" strokeWidth="2.2" opacity="0.45" />
      <circle cx="19.5" cy="16" r="8.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M16 9.6a8.5 8.5 0 0 1 0 12.8 8.5 8.5 0 0 1 0-12.8Z" fill="currentColor" opacity="0.9" />
    </svg>
  );
}
