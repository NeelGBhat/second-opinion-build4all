'use client';
/**
 * In-memory worksheet state. Deliberately NOT persisted: no localStorage/IndexedDB, no URL serialization,
 * no telemetry. Reloading the page clears everything. Language changes keep every edit.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import type { Bill, BillLine } from '../schema/bill';
import { emptyBill, nextLineId } from '../schema/bill';
import type { Confirmations } from '../confirm/apply';
import { t as translate, type Locale } from '../i18n';
import type { Param } from '../engine/types';
import type { SampleId } from '../samples';

export type Source =
  | { kind: 'sample'; id: SampleId }
  | { kind: 'upload'; fileName: string; method: 'pdf_text' | 'ocr'; pages: number; warnings: number }
  | { kind: 'manual' };

export type Context = Omit<Confirmations, 'line_units' | 'line_kinds'>;

export const UNKNOWN_CONTEXT: Context = {
  reference_facility_id: null, setting: 'unknown', component: 'unknown', payer: 'unknown', self_pay_confirmed: false,
  completeness: 'unknown', service_from: null, service_to: null, admit_date: null, discharge_date: null,
};

export type LetterDraft = { text: string; basis: string; locale: Locale };

export type State = {
  locale: Locale;
  source: Source | null;
  original: Bill | null; // as extracted/loaded, for "Reset to the document"
  bill: Bill | null; // working lines + totals (patient edits)
  context: Context;
  checked: boolean; // patient pressed "Run the checks" at least once
  letter: LetterDraft | null; // only set once the patient edits the letter text
  script: LetterDraft | null;
};

type Action =
  | { type: 'locale'; locale: Locale }
  | { type: 'load'; source: Source; bill: Bill; context: Context }
  | { type: 'line'; id: string; patch: Partial<BillLine> }
  | { type: 'addLine' }
  | { type: 'removeLine'; id: string }
  | { type: 'totals'; patch: Partial<Bill['totals']> }
  | { type: 'context'; patch: Partial<Context> }
  | { type: 'reset' }
  | { type: 'checked' }
  | { type: 'letter'; draft: LetterDraft | null }
  | { type: 'script'; draft: LetterDraft | null }
  | { type: 'clear' };

const initial: State = { locale: 'en', source: null, original: null, bill: null, context: UNKNOWN_CONTEXT, checked: false, letter: null, script: null };

function markEdited(l: BillLine, fields: string[]): BillLine {
  return { ...l, provenance: { ...l.provenance, edited: [...new Set([...l.provenance.edited, ...fields])] } };
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'locale': return { ...s, locale: a.locale };
    case 'load': return { ...initial, locale: s.locale, source: a.source, original: a.bill, bill: a.bill, context: a.context };
    case 'line': {
      if (!s.bill) return s;
      return { ...s, bill: { ...s.bill, lines: s.bill.lines.map((l) => (l.id === a.id ? markEdited({ ...l, ...a.patch }, Object.keys(a.patch)) : l)) } };
    }
    case 'addLine': {
      const b = s.bill ?? emptyBill();
      const id = nextLineId(b.lines);
      const line: BillLine = {
        id, kind: 'charge', service_date: s.context.service_from, revenue_code: null, code: null, charge_code: null, modifiers: [], modifiers_visible: false,
        description: '', quantity: '1', unit: null, unit_price_cents: null, amount_cents: null, provider_scope: null, encounter: null,
        provenance: { page: null, row: null, original: {}, source: 'manual', edited: [] },
      };
      return { ...s, bill: { ...b, lines: [...b.lines, line] } };
    }
    case 'removeLine': return s.bill ? { ...s, bill: { ...s.bill, lines: s.bill.lines.filter((l) => l.id !== a.id) } } : s;
    case 'totals': return s.bill ? { ...s, bill: { ...s.bill, totals: { ...s.bill.totals, ...a.patch } } } : s;
    case 'context': return { ...s, context: { ...s.context, ...a.patch } };
    case 'reset': return { ...s, bill: s.original, letter: null, script: null };
    case 'checked': return { ...s, checked: true };
    case 'letter': return { ...s, letter: a.draft };
    case 'script': return { ...s, script: a.draft };
    case 'clear': return { ...initial, locale: s.locale };
  }
}

const Ctx = createContext<{ state: State; dispatch: (a: Action) => void } | null>(null);

export function WorksheetProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  useEffect(() => { document.documentElement.lang = state.locale === 'es' ? 'es' : 'en'; }, [state.locale]);
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWorksheet() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useWorksheet outside WorksheetProvider');
  return v;
}

export function useT() {
  const { state } = useWorksheet();
  return useCallback((key: string, params?: Record<string, Param>) => translate(state.locale, key, params), [state.locale]);
}
