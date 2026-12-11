/**
 * Pure analysis engine: Bill + ReferenceSnapshot → AnalysisResult. No I/O, no clock, no randomness.
 * Runs identically in the browser (arbitrary documents, on device) and in /api/analyze (synthetic samples).
 */
import type { Bill } from '../schema/bill';
import type { ReferenceSnapshot } from '../schema/reference';
import type { AnalysisResult, CheckSummary, EngineConfig, Finding, RuleId, Unchecked } from './types';
import { RULE_IDS } from './types';
import { digest, type Ctx, type RuleOutput } from './helpers';
import { r1, r4, r8, r10 } from './rules/internal';
import { r5, r6, r7, r9 } from './rules/price';
import { r2, r3 } from './rules/coding';
import { SUPPLY_PHRASES } from './supply-phrases';

export const ENGINE_VERSION = '1.0.0';

export const DEFAULT_CONFIG: EngineConfig = {
  r4_tolerance_cents: 1,
  price_tolerance_pct: 1,
  r9_ratio_threshold: 5,
  mrf_lookback_days: 365,
  supply_phrases: SUPPLY_PHRASES,
};

export function analyze(bill: Bill, snapshot: ReferenceSnapshot, config: EngineConfig = DEFAULT_CONFIG): AnalysisResult {
  const b: Bill = structuredClone(bill);
  const ctx: Ctx = { bill: b, snap: snapshot, cfg: config, order: new Map(b.lines.map((l, i) => [l.id, i])) };
  const outputs: RuleOutput[] = [r1(ctx), r2(ctx), r3(ctx), ...r4(ctx), r5(ctx), r6(ctx), r7(ctx), r8(ctx), r9(ctx), r10(ctx)];

  const rank = (r: RuleId) => RULE_IDS.indexOf(r);
  const firstLine = (ids: string[]) => (ids.length ? Math.min(...ids.map((id) => ctx.order.get(id) ?? 0)) : Number.MAX_SAFE_INTEGER);
  const findings: Finding[] = outputs.flatMap((o) => o.findings)
    .sort((x, y) => x.priority - y.priority || rank(x.rule) - rank(y.rule) || firstLine(x.line_ids) - firstLine(y.line_ids) || x.id.localeCompare(y.id));
  const unchecked: Unchecked[] = outputs.flatMap((o) => o.unchecked)
    .sort((x, y) => rank(x.rule) - rank(y.rule) || firstLine(x.line_ids) - firstLine(y.line_ids));
  const checks: CheckSummary[] = RULE_IDS.map((r) => outputs.find((o) => o.summary.rule === r)!.summary);

  const headlineFindings = findings.filter((f) => f.counts_toward_headline && f.rule === 'R4' && f.variant === 'line' && (f.amount_cents ?? 0) > 0);
  const headlineIds = [...new Set(headlineFindings.flatMap((f) => f.line_ids))].sort((a, z) => (ctx.order.get(a) ?? 0) - (ctx.order.get(z) ?? 0));
  const firedLineIds = new Set(findings.flatMap((f) => f.line_ids));
  const uncheckedLines = new Set(unchecked.flatMap((u) => u.line_ids).filter((id) => !firedLineIds.has(id)));

  return {
    engine_version: ENGINE_VERSION,
    snapshot_id: snapshot.snapshot_id,
    manifest_id: snapshot.manifest_id,
    bill_digest: digest(bill),
    findings,
    unchecked,
    checks,
    headline: { amount_cents: headlineFindings.reduce((s, f) => s + (f.amount_cents ?? 0), 0), line_ids: headlineIds, basis: 'line_arithmetic' },
    counts: {
      lines: b.lines.length,
      charge_lines: b.lines.filter((l) => l.kind === 'charge').length,
      findings: findings.length,
      unchecked_lines: uncheckedLines.size,
      rules_run: checks.filter((c) => c.applicable).length,
      rules_not_applicable: checks.filter((c) => !c.applicable).length,
    },
  };
}

export type { AnalysisResult, Finding, Unchecked, CheckSummary, EngineConfig } from './types';
