/**
 * Engine output contract. Everything here is plain data (JSON-serialisable) so the same result can be
 * produced in the browser and on the server and compared byte-for-byte.
 * Display strings are never produced here: messages are i18n keys + params, money is integer cents
 * (Medicare amounts in mills), formatted by the UI per locale.
 */
export type RuleId = 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6' | 'R7' | 'R8' | 'R9' | 'R10';
export const RULE_IDS: RuleId[] = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'R10'];

export type Classification =
  | 'arithmetic' // R4 — bill-internal math
  | 'duplicate_question' // R1
  | 'unit_limit_question' // R2
  | 'pair_question' // R3
  | 'price_benchmark' // R5 — hospital's own published gross charge
  | 'cash_price_question' // R6
  | 'negotiated_context' // R7
  | 'date_question' // R8
  | 'medicare_benchmark' // R9
  | 'supply_question'; // R10

export type Evidence = 'strong' | 'moderate' | 'weak';
export type Param = string | number | boolean | null;
export type MessageRef = { key: string; params: Record<string, Param> };

export type ValueKind = 'money' | 'mills' | 'qty' | 'text' | 'date' | 'ratio' | 'code';
export type ReceiptValue = { label: string; value: Param; kind: ValueKind; original?: string | null };

export type ReferenceCitation = {
  source_id: string;
  title: string;
  publisher: string;
  url: string | null;
  version: string | null;
  effective_start: string | null;
  effective_end: string | null;
  /** Where in the source: e.g. raw CSV physical line(s) + chargemaster id, or file row. */
  locator: string;
  values: ReceiptValue[];
  synthetic: boolean;
};

export type Receipt = {
  /** "Your bill": the confirmed lines this finding is about. */
  bill: { line_id: string; values: ReceiptValue[] }[];
  /** "Published reference": null for bill-internal checks (R1, R4, R8, R10). */
  reference: ReferenceCitation | null;
  /** "How we compared them". */
  method: MessageRef;
  /** Deterministic equation with params; rendered per locale. */
  equation: MessageRef;
};

export type Finding = {
  id: string; // `${rule}${variant ? '.' + variant : ''}:${line_ids.join(',')}`
  rule: RuleId;
  variant: string | null; // R4: 'line' | 'subtotal' | 'balance'
  line_ids: string[];
  classification: Classification;
  evidence: Evidence;
  /** 1 = review first. Priority is about what to look at, not proof of an overcharge. */
  priority: 1 | 2 | 3;
  /** Signed proposed discrepancy per line in cents, null when the rule proposes no dollar figure. */
  discrepancy_by_line: Record<string, number | null>;
  /** Total figure shown on this card (cents) or null. */
  amount_cents: number | null;
  counts_toward_headline: boolean;
  title: MessageRef;
  explanation: MessageRef;
  /** The specific question to ask (used in the letter and call script). */
  question: MessageRef;
  notes: MessageRef[];
  receipt: Receipt;
};

export type UncheckedReason =
  | 'no_code' | 'reference_not_in_public_build' | 'no_reference_row' | 'ambiguous_reference' | 'reference_value_missing'
  | 'unit_unknown' | 'unit_mismatch' | 'modifier_mismatch' | 'price_missing' | 'fields_missing' | 'facility_not_matched'
  | 'setting_not_outpatient' | 'component_not_facility' | 'date_unknown' | 'interval_unknown' | 'reference_not_effective'
  | 'reference_date_distant' | 'not_self_pay' | 'discounts_not_allocable' | 'not_insured' | 'reference_not_loaded'
  | 'packaging_unknown' | 'no_medicare_rate' | 'units_unknown' | 'modifiers_not_shown' | 'details_missing'
  | 'modifier_context_unknown' | 'statement_incomplete' | 'totals_missing' | 'no_mue' | 'credit_line' | 'packaged'
  | 'reversed_on_statement' | 'unit_price_rounding' | 'sign_mismatch';

export type Unchecked = {
  rule: RuleId;
  variant: string | null;
  line_ids: string[];
  reason: UncheckedReason;
  /** Optional context shown with the reason (e.g. an ASP limit when packaging is unknown). */
  context: ReceiptValue[];
  citation: ReferenceCitation | null;
};

export type CheckSummary = {
  rule: RuleId;
  /** false when the whole rule does not apply to this bill (e.g. R6 for an insured bill). */
  applicable: boolean;
  not_applicable_reason: UncheckedReason | null;
  eligible_lines: number;
  fired: number;
  passed: number;
  unchecked: number;
};

export type AnalysisResult = {
  engine_version: string;
  snapshot_id: string;
  manifest_id: string;
  bill_digest: string;
  findings: Finding[];
  unchecked: Unchecked[];
  checks: CheckSummary[];
  headline: {
    /** "Amount to ask about": positive, independent, verified line arithmetic only. */
    amount_cents: number;
    line_ids: string[];
    basis: 'line_arithmetic';
  };
  counts: { lines: number; charge_lines: number; findings: number; unchecked_lines: number; rules_run: number; rules_not_applicable: number };
};

export type EngineConfig = {
  /** R4 per-line tolerance in cents (rounding). */
  r4_tolerance_cents: number;
  /** R5/R6/R7 trigger: line unit price > reference × (1 + pct/100). */
  price_tolerance_pct: number;
  /** R9 demo heuristic. */
  r9_ratio_threshold: number;
  /** R5–R7: service date may precede the hospital file date by at most this many days. */
  mrf_lookback_days: number;
  /** R10 project-authored phrase list. */
  supply_phrases: string[];
};
