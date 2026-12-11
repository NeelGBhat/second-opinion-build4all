import type { CSSProperties, ReactNode } from 'react';

/**
 * Marks a person makes on a paper bill: a highlighter swipe and a ballpoint circle or tick.
 * Decorative only (aria-hidden SVG); the meaning always travels in words beside the mark.
 * Each mark draws once when it mounts; give it a new `key` to draw it again after a change.
 */

type Hue = 'yellow' | 'green' | 'pink';

const delayStyle = (delay?: number): CSSProperties | undefined => (delay ? ({ '--delay': `${delay}ms` } as CSSProperties) : undefined);

export function Highlight({ hue = 'yellow', children, delay, className = '' }: { hue?: Hue; children: ReactNode; delay?: number; className?: string }) {
  return <span className={`hl hl-${hue} hl-swipe ${className}`} style={delayStyle(delay)}>{children}</span>;
}

/** A loop that overshoots where it started, like a quick hand. */
const LOOP = 'M9,24 C5,10 36,3 60,4 C86,5 98,13 95,24 C92,35 63,39 41,38 C17,37 3,30 6,19 C8,12 18,8 30,6';

export function Circled({ children, delay, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <span className={`circled ${className}`}>
      {children}
      <svg viewBox="0 0 100 42" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className="pen-stroke pen-draw" pathLength={1} d={LOOP} style={delayStyle(delay)} />
      </svg>
    </span>
  );
}

export function Tick({ delay, className = 'size-5' }: { delay?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path className="pen-stroke pen-draw" pathLength={1} d="M3.5 13.5 C5.5 15 7.5 17.2 9.2 19.6 C11.8 13.4 15.6 8.2 21 3.8" style={delayStyle(delay)} />
    </svg>
  );
}

/** A hand-drawn arrow from a margin note toward the figure it explains. */
export function Arrow({ delay, className = 'w-10 h-6' }: { delay?: number; className?: string }) {
  return (
    <svg viewBox="0 0 48 24" className={className} aria-hidden="true" focusable="false">
      <path className="pen-stroke pen-draw" pathLength={1} d="M46 18 C34 20 18 17 5 9 M5 9 C9 9 12 8.5 14.5 7.5 M5 9 C6.5 12 8 14 9.5 15.5" style={delayStyle(delay)} />
    </svg>
  );
}

/** The disclosure mark inside a <summary>: a small pen chevron that turns when open. */
export function SummaryMark() {
  return (
    <svg viewBox="0 0 12 12" className="summary-mark size-[0.8em] mr-1.5 align-[-0.05em]" aria-hidden="true" focusable="false">
      <path className="pen-stroke" d="M3.5 1.8 L8.6 6 L3.5 10.2" />
    </svg>
  );
}
