/** Bill-internal rules: R1 duplicates, R4 arithmetic, R8 dates, R10 routine supplies. No external reference. */
import { multiplyQuantityCents } from '../../schema/money';
import type { Finding, Unchecked } from '../types';
import { charges, findingId, lineValues, liveCharges, msg, reversals, sortIds, summarize, uncheck, type Ctx, type RuleOutput } from '../helpers';

const method = (k: string) => msg(`${k}.method`);

/**
 * The ids of the one subset of `items` whose differences sum to `target`, or null when no subset or more than one does.
 * Used to tell which line errors a printed total already corrected. Bounded: more than 16 candidates → null.
 */
export function uniqueSubset(items: { id: string; diff: number }[], target: number): string[] | null {
  if (items.length === 0 || items.length > 16) return null;
  let found: string[] | null = null;
  for (let mask = 1; mask < 1 << items.length; mask++) {
    let sum = 0;
    for (let i = 0; i < items.length; i++) if (mask & (1 << i)) sum += items[i].diff;
    if (sum !== target) continue;
    if (found) return null;
    found = items.filter((_, i) => mask & (1 << i)).map((x) => x.id);
  }
  return found;
}

export function r4(ctx: Ctx): RuleOutput[] {
  const { bill, cfg } = ctx;
  const findings: Finding[] = [];
  const unchecked: Unchecked[] = [];
  const eligible: string[] = [];
  const rev = reversals(bill);
  const reversedCredits = new Set(rev.values());

  for (const l of bill.lines) {
    const complete = l.quantity !== null && l.unit_price_cents !== null && l.amount_cents !== null;
    if (l.kind !== 'charge' && !complete) continue; // printed-only credits/adjustments have no line math
    eligible.push(l.id);
    if (!complete) { unchecked.push(uncheck('R4', [l.id], 'fields_missing', 'line')); continue; }
    // A charge reversed on this statement (and its reversal) never reaches the balance: no line claim either way.
    if (rev.has(l.id) || reversedCredits.has(l.id)) { unchecked.push(uncheck('R4', [l.id], 'reversed_on_statement', 'line')); continue; }
    const computed = multiplyQuantityCents(l.quantity!, l.unit_price_cents!);
    const diff = l.amount_cents! - computed;
    if (Math.abs(diff) <= cfg.r4_tolerance_cents) continue;
    // Opposite signs (e.g. OCR dropped a reversal's parentheses): a reading problem, not a billing difference.
    if (computed !== 0 && l.amount_cents !== 0 && Math.sign(computed) !== Math.sign(l.amount_cents!)) { unchecked.push(uncheck('R4', [l.id], 'sign_mismatch', 'line')); continue; }
    // A unit price printed to the cent can hide up to ½¢ per unit, so |qty| × ½¢ is indistinguishable from rounding.
    if (Math.abs(diff) <= Math.abs(Number(l.quantity)) * 0.5) { unchecked.push(uncheck('R4', [l.id], 'unit_price_rounding', 'line')); continue; }
    const over = diff > 0;
    findings.push({
      id: findingId('R4', 'line', [l.id]), rule: 'R4', variant: 'line', line_ids: [l.id], classification: 'arithmetic', evidence: 'strong',
      priority: over ? 1 : 2, discrepancy_by_line: { [l.id]: diff }, amount_cents: diff, counts_toward_headline: over,
      title: msg(over ? 'r4.line.title_over' : 'r4.line.title_under', { description: l.description }),
      explanation: msg('r4.line.explain', { qty: l.quantity, unit_price: l.unit_price_cents, computed, printed: l.amount_cents, diff }),
      question: msg(over ? 'r4.line.question_over' : 'r4.line.question_under', { description: l.description, date: l.service_date, computed, printed: l.amount_cents, diff }),
      notes: [],
      receipt: { bill: [{ line_id: l.id, values: lineValues(l) }], reference: null, method: method('r4.line'), equation: msg('r4.line.equation', { qty: l.quantity, unit_price: l.unit_price_cents, computed, printed: l.amount_cents, diff }) },
    });
  }
  const lineFindings = () => findings.filter((f) => f.variant === 'line');
  /** Take line findings out of the headline. `only` = the ids a printed total already corrected; otherwise every line. */
  const discount = (note: string, only?: string[]) => {
    for (const f of lineFindings()) {
      if (only && !only.includes(f.line_ids[0])) continue;
      if (!f.counts_toward_headline && f.notes.length) continue;
      f.counts_toward_headline = false; f.priority = 2; f.notes.push(msg(note));
    }
  };

  // Subtotal: complete statement + printed total charges + every charge/reversal line has a printed amount.
  // Charge reversals ('credit') belong to total charges; adjustments and payments do not.
  const ch = bill.lines.filter((l) => l.kind === 'charge' || l.kind === 'credit');
  const total = bill.totals.total_charges_cents;
  if (bill.completeness !== 'complete') unchecked.push(uncheck('R4', [], 'statement_incomplete', 'subtotal'));
  else if (total === null) unchecked.push(uncheck('R4', [], 'totals_missing', 'subtotal'));
  else if (ch.some((l) => l.amount_cents === null)) unchecked.push(uncheck('R4', ch.filter((l) => l.amount_cents === null).map((l) => l.id), 'fields_missing', 'subtotal'));
  else {
    const sum = ch.reduce((s, l) => s + l.amount_cents!, 0);
    const subtotalDiff = total - sum;
    if (Math.abs(subtotalDiff) > cfg.r4_tolerance_cents) {
      // If exactly one set of line errors accounts for the gap, the hospital's total already uses those corrected amounts.
      const corrected = uniqueSubset(lineFindings().map((f) => ({ id: f.line_ids[0], diff: f.amount_cents! })), -subtotalDiff);
      findings.push({
        id: findingId('R4', 'subtotal', []), rule: 'R4', variant: 'subtotal', line_ids: [], classification: 'arithmetic', evidence: 'strong',
        priority: 2, discrepancy_by_line: {}, amount_cents: subtotalDiff, counts_toward_headline: false,
        title: msg('r4.subtotal.title'), explanation: msg('r4.subtotal.explain', { sum, printed: total, diff: subtotalDiff, lines: ch.length }),
        question: msg('r4.subtotal.question', { sum, printed: total, diff: subtotalDiff }),
        notes: corrected ? [msg('r4.note.subtotal_explained_by_lines')] : [msg('r4.note.not_added')],
        receipt: { bill: [], reference: null, method: method('r4.subtotal'), equation: msg('r4.subtotal.equation', { sum, printed: total, diff: subtotalDiff, lines: ch.length }) },
      });
      if (corrected) discount('r4.note.total_uses_corrected', corrected);
      else discount('r4.note.totals_disagree');
    }
  }

  // Balance = total charges + adjustments + payments (all printed or derivable from lines); never total vs balance alone.
  const bal = bill.totals.balance_due_cents;
  if (bal !== null) {
    const sumKind = (kinds: string[]) => {
      const ls = bill.lines.filter((l) => kinds.includes(l.kind));
      return ls.length && ls.every((l) => l.amount_cents !== null) ? ls.reduce((s, l) => s + l.amount_cents!, 0) : null;
    };
    const adj = bill.totals.adjustments_cents ?? sumKind(['adjustment']);
    const pay = bill.totals.payments_cents ?? sumKind(['payment']);
    if (bill.completeness !== 'complete') unchecked.push(uncheck('R4', [], 'statement_incomplete', 'balance'));
    else if (total === null || adj === null || pay === null) unchecked.push(uncheck('R4', [], 'totals_missing', 'balance'));
    else {
      const expected = total + adj + pay;
      const diff = bal - expected;
      if (Math.abs(diff) > cfg.r4_tolerance_cents) {
        findings.push({
          id: findingId('R4', 'balance', []), rule: 'R4', variant: 'balance', line_ids: [], classification: 'arithmetic', evidence: 'strong',
          priority: 2, discrepancy_by_line: {}, amount_cents: diff, counts_toward_headline: false,
          title: msg('r4.balance.title'), explanation: msg('r4.balance.explain', { total, adj, pay, expected, printed: bal, diff }),
          question: msg('r4.balance.question', { expected, printed: bal, diff }), notes: [msg('r4.note.not_added')],
          receipt: { bill: [], reference: null, method: method('r4.balance'), equation: msg('r4.balance.equation', { total, adj, pay, expected, printed: bal, diff }) },
        });
        // Only lines whose excess still reaches the balance may count: drop those the balance already left out,
        // and every line when the balance cannot be reconciled with them.
        const counted = lineFindings().filter((f) => f.counts_toward_headline);
        const already = uniqueSubset(counted.map((f) => ({ id: f.line_ids[0], diff: f.amount_cents! })), -diff);
        if (already) discount('r4.note.balance_uses_corrected', already);
        else discount('r4.note.totals_disagree');
      }
    }
  }
  return [{ findings, unchecked, summary: summarize('R4', eligible, findings, unchecked) }];
}

export function r1(ctx: Ctx): RuleOutput {
  const findings: Finding[] = [];
  const unchecked: Unchecked[] = [];
  const ch = charges(ctx.bill);
  // A reversal credit (same code/date, equal and opposite amount) cancels one matching charge before grouping.
  const live = liveCharges(ctx.bill);
  const groups = new Map<string, typeof ch>();
  for (const l of live) {
    const key = JSON.stringify([l.service_date, l.code, l.charge_code, l.description.trim().toUpperCase(), l.quantity, l.unit, l.unit_price_cents, l.amount_cents,
      [...l.modifiers].sort(), l.provider_scope, l.encounter]);
    groups.set(key, [...(groups.get(key) ?? []), l]);
  }
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const ids = sortIds(ctx, g.map((l) => l.id));
    if (g.some((l) => !l.service_date || (!l.code && !l.charge_code))) { unchecked.push(uncheck('R1', ids, 'details_missing')); continue; }
    if (g.some((l) => !l.modifiers_visible)) { unchecked.push(uncheck('R1', ids, 'modifiers_not_shown')); continue; }
    const l = g[0];
    findings.push({
      id: findingId('R1', null, ids), rule: 'R1', variant: null, line_ids: ids, classification: 'duplicate_question', evidence: 'moderate', priority: 2,
      discrepancy_by_line: Object.fromEntries(ids.map((id) => [id, null])), amount_cents: null, counts_toward_headline: false,
      title: msg('r1.title', { description: l.description, count: g.length }),
      explanation: msg('r1.explain', { count: g.length, date: l.service_date, code: l.code }),
      question: msg('r1.question', { description: l.description, date: l.service_date, count: g.length }),
      notes: [msg('r1.note.legitimate_repeats')],
      receipt: { bill: g.map((x) => ({ line_id: x.id, values: lineValues(x) })), reference: null, method: method('r1'), equation: msg('r1.equation', { count: g.length }) },
    });
  }
  return { findings, unchecked, summary: summarize('R1', ch.map((l) => l.id), findings, unchecked) };
}

export function r8(ctx: Ctx): RuleOutput {
  const { bill } = ctx;
  const [from, to] = bill.admit_date && bill.discharge_date ? [bill.admit_date, bill.discharge_date] : [bill.service_from, bill.service_to];
  if (!from || !to) return { findings: [], unchecked: [], summary: summarize('R8', [], [], [], 'interval_unknown') };
  const findings: Finding[] = [];
  const unchecked: Unchecked[] = [];
  const ch = liveCharges(bill);
  for (const l of ch) {
    if (!l.service_date) { unchecked.push(uncheck('R8', [l.id], 'date_unknown')); continue; }
    if (l.service_date >= from && l.service_date <= to) continue;
    findings.push({
      id: findingId('R8', null, [l.id]), rule: 'R8', variant: null, line_ids: [l.id], classification: 'date_question', evidence: 'moderate', priority: 2,
      discrepancy_by_line: { [l.id]: null }, amount_cents: null, counts_toward_headline: false,
      title: msg('r8.title', { description: l.description }), explanation: msg('r8.explain', { date: l.service_date, from, to }),
      question: msg('r8.question', { description: l.description, date: l.service_date, from, to }), notes: [msg('r8.note.posting_dates')],
      receipt: { bill: [{ line_id: l.id, values: lineValues(l) }], reference: null, method: method('r8'), equation: msg('r8.equation', { date: l.service_date, from, to }) },
    });
  }
  return { findings, unchecked, summary: summarize('R8', ch.map((l) => l.id), findings, unchecked) };
}

export function r10(ctx: Ctx): RuleOutput {
  const findings: Finding[] = [];
  const ch = liveCharges(ctx.bill);
  for (const l of ch) {
    const desc = l.description.toUpperCase();
    const phrase = ctx.cfg.supply_phrases.find((p) => new RegExp(`(^|[^A-Z0-9])${p.toUpperCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^A-Z0-9]|$)`).test(desc));
    if (!phrase) continue;
    findings.push({
      id: findingId('R10', null, [l.id]), rule: 'R10', variant: null, line_ids: [l.id], classification: 'supply_question', evidence: 'weak', priority: 3,
      discrepancy_by_line: { [l.id]: null }, amount_cents: null, counts_toward_headline: false,
      title: msg('r10.title', { description: l.description }), explanation: msg('r10.explain', { phrase }),
      question: msg('r10.question', { description: l.description, date: l.service_date }), notes: [msg('r10.note.heuristic')],
      receipt: { bill: [{ line_id: l.id, values: lineValues(l) }], reference: null, method: method('r10'), equation: msg('r10.equation', { phrase }) },
    });
  }
  return { findings, unchecked: [], summary: summarize('R10', ch.map((l) => l.id), findings, []) };
}
