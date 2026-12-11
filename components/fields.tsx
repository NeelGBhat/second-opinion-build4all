'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { parseMoneyToCents, parseQuantity } from '@/lib/schema/money';
import { motion } from 'motion/react';

export const centsToInput = (c: number | null) => (c === null ? '' : `${c < 0 ? '-' : ''}${(Math.abs(c) / 100).toFixed(2)}`);

type Common = { label: string; hideLabelFrom?: 'lg'; invalidText: string; className?: string; describedBy?: string; testId?: string; edited?: boolean };

function Label({ htmlFor, label, hideLabelFrom }: { htmlFor: string; label: string; hideLabelFrom?: 'lg' }) {
  return <label htmlFor={htmlFor} className={`block text-[0.8rem] font-medium text-slate mb-1.5 ${hideLabelFrom === 'lg' ? 'lg:sr-only' : ''}`}>{label}</label>;
}

/** Text that must parse before it is committed; keeps what the person typed while it is invalid. */
function ParsedInput<T>({ value, toText, parse, onCommit, label, hideLabelFrom, invalidText, className, inputMode, describedBy, testId, edited, align = 'left' }:
  Common & { value: T; toText: (v: T) => string; parse: (s: string) => { ok: true; v: T } | { ok: false }; onCommit: (v: T) => void; inputMode?: 'decimal' | 'text'; align?: 'left' | 'right' }) {
  const id = useId();
  const [text, setText] = useState(toText(value));
  const [bad, setBad] = useState(false);
  const external = toText(value);
  const mine = useRef(external); // last value this field committed itself
  useEffect(() => { if (external !== mine.current) { mine.current = external; setText(external); setBad(false); } }, [external]);
  return (
    <div className={className}>
      <Label htmlFor={id} label={label} hideLabelFrom={hideLabelFrom} />
      <input id={id} data-testid={testId} className={`field num ${align === 'right' ? 'text-right' : ''} ${edited ? 'is-edited' : ''}`} inputMode={inputMode} value={text} aria-invalid={bad}
        aria-describedby={[bad ? `${id}-err` : '', describedBy ?? ''].join(' ').trim() || undefined}
        onChange={(e) => { setText(e.target.value); const r = parse(e.target.value); setBad(!r.ok); if (r.ok) { mine.current = toText(r.v); onCommit(r.v); } }} />
      {bad && <p id={`${id}-err`} className="mt-1.5 flex items-start gap-1 text-[0.8rem] font-medium text-clinical"><CircleAlert aria-hidden="true" className="size-3.5 mt-0.5 flex-none" />{invalidText}</p>}
    </div>
  );
}

export function MoneyInput(p: Common & { value: number | null; onCommit: (c: number | null) => void }) {
  return <ParsedInput {...p} inputMode="decimal" align="right" toText={centsToInput}
    parse={(s) => { if (s.trim() === '') return { ok: true, v: null }; const c = parseMoneyToCents(s); return c === null ? { ok: false } : { ok: true, v: c }; }} />;
}

export function QtyInput(p: Common & { value: string | null; onCommit: (q: string | null) => void }) {
  return <ParsedInput {...p} inputMode="decimal" align="right" toText={(v) => v ?? ''}
    parse={(s) => { if (s.trim() === '') return { ok: true, v: null }; const q = parseQuantity(s); return q === null ? { ok: false } : { ok: true, v: q }; }} />;
}

export function TextInput({ value, onCommit, label, hideLabelFrom, className, testId, maxLength = 120 }: { value: string | null; onCommit: (s: string | null) => void; label: string; hideLabelFrom?: 'lg'; className?: string; testId?: string; maxLength?: number }) {
  const id = useId();
  return (
    <div className={className}>
      <Label htmlFor={id} label={label} hideLabelFrom={hideLabelFrom} />
      <input id={id} data-testid={testId} className="field" value={value ?? ''} maxLength={maxLength} onChange={(e) => onCommit(e.target.value === '' ? null : e.target.value)} />
    </div>
  );
}

export function DateInput({ value, onCommit, label, hideLabelFrom, className }: { value: string | null; onCommit: (s: string | null) => void; label: string; hideLabelFrom?: 'lg'; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <Label htmlFor={id} label={label} hideLabelFrom={hideLabelFrom} />
      <input id={id} type="date" className="field num" value={value ?? ''} onChange={(e) => onCommit(/^\d{4}-\d{2}-\d{2}$/.test(e.target.value) ? e.target.value : null)} />
    </div>
  );
}

export function Choice<T extends string>({ legend, name, value, options, onChange, hint }: { legend: string; name: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; hint?: string }) {
  const hintId = useId();
  return (
    <fieldset className="grid gap-2" aria-describedby={hint ? hintId : undefined}>
      <legend className="font-semibold text-[0.98rem] mb-1">{legend}</legend>
      {hint && <p id={hintId} className="text-[0.85rem] text-slate -mt-1">{hint}</p>}
      <div className="segmented">
        {options.map((o) => (
          <label key={o.value}>
            {value === o.value && <motion.span aria-hidden="true" layoutId={`seg-${hintId}`} className="seg-thumb" transition={{ type: 'spring', stiffness: 520, damping: 40 }} />}
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span className="relative">{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
