/**
 * Washington Hospital (Fremont) MRF ingestion — CMS HPT v3.0.0 tall CSV.
 *
 * Streams the raw file (never loads it whole), keeps the source line number of every record,
 * collapses the per-payer rows of one chargemaster (CDM) item into a single item record, and
 * keeps every candidate item per HCPCS code so ambiguity can be detected downstream.
 *
 * Outputs (idempotent, deterministic ordering):
 *   data/work/hospital/items.ndjson   all outpatient/both items with a HCPCS code (LOCAL ONLY, includes CPT)
 *   data/work/hospital/summary.json   row counts and exclusions
 *
 * Usage: pnpm data:ingest:hospital  (tsx scripts/ingest/hospital/ingest.ts [path])
 */
import { createReadStream, mkdirSync, writeFileSync, openSync, readSync, closeSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parse } from 'csv-parse';
import { parseMoneyToCents } from '../../../lib/schema/money';
import { classifyCode, type CodeClass } from '../../../lib/data/licensing';

const RAW = process.argv[2] ?? 'data/raw/washington/standardcharges.csv';
const OUT_DIR = 'data/work/hospital';
export const PARSER_VERSION = 'wthd-v3-tall@1';

export type HospitalItem = {
  item_key: string; // cdm|setting|modifiers|drug_unit|drug_unit_type
  cdm: string;
  description: string;
  hcpcs: string;
  code_class: CodeClass;
  revenue_code: string | null;
  ndc: string | null;
  setting: 'outpatient' | 'both';
  modifiers: string;
  drug_unit: string | null; // e.g. "20.0000"
  drug_unit_type: string | null; // ME, ML, UN, GR, F2, EA
  gross_cents: number | null;
  cash_cents: number | null;
  min_cents: number | null;
  max_cents: number | null;
  payer_rows: number;
  inconsistent_fields: string[]; // fields that differ across payer rows of the same item
  source_lines: number[]; // first few physical line numbers in the raw file
  source_line_count: number;
};

type Acc = HospitalItem & { _v: Record<'gross' | 'cash' | 'min' | 'max', Set<string>> };

function readHead(path: string, bytes = 16384): string {
  const fd = openSync(path, 'r');
  const buf = Buffer.alloc(bytes);
  const n = readSync(fd, buf, 0, bytes, 0);
  closeSync(fd);
  return buf.subarray(0, n).toString('utf8');
}

/** RFC-4180 single-line parser for the two metadata header lines. */
export function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out;
}

async function sha256File(path: string): Promise<string> {
  const h = createHash('sha256');
  for await (const chunk of createReadStream(path)) h.update(chunk as Buffer);
  return h.digest('hex');
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const rawSha = await sha256File(RAW);
  const headLines = readHead(RAW).replace(/^﻿/, '').split(/\r?\n/);
  const metaNames = parseCsvLine(headLines[0]);
  const metaVals = parseCsvLine(headLines[1]);
  const meta: Record<string, string> = {};
  metaNames.forEach((k, i) => (meta[k.length > 80 ? 'attestation_statement' : k] = metaVals[i] ?? ''));

  const items = new Map<string, Acc>();
  const counts = { records: 0, inpatient: 0, no_hcpcs: 0, kept_rows: 0, unknown_setting: 0 };
  const parser = createReadStream(RAW).pipe(parse({ from_line: 3, columns: true, info: true, bom: true }));

  for await (const { record: r, info } of parser as AsyncIterable<{ record: Record<string, string>; info: { lines: number } }>) {
    counts.records++;
    const setting = r.setting;
    if (setting === 'inpatient') { counts.inpatient++; continue; }
    if (setting !== 'outpatient' && setting !== 'both') { counts.unknown_setting++; continue; }
    let cdm = '', hcpcs = '';
    let rc: string | null = null, ndc: string | null = null;
    for (const k of [1, 2, 3, 4]) {
      const t = r[`code|${k}|type`], v = (r[`code|${k}`] ?? '').trim();
      if (!t || !v) continue;
      if (t === 'CDM') cdm = v;
      else if (t === 'HCPCS') hcpcs = v.toUpperCase();
      else if (t === 'RC') rc = v;
      else if (t === 'NDC') ndc = v;
    }
    if (!hcpcs) { counts.no_hcpcs++; continue; }
    counts.kept_rows++;
    const modifiers = (r.modifiers ?? '').trim();
    const drugUnit = (r.drug_unit_of_measurement ?? '').trim() || null;
    const drugType = (r.drug_type_of_measurement ?? '').trim() || null;
    const key = [cdm, setting, modifiers, drugUnit ?? '', drugType ?? ''].join('|');
    let acc = items.get(key);
    if (!acc) {
      acc = {
        item_key: key, cdm, description: r.description, hcpcs, code_class: classifyCode(hcpcs), revenue_code: rc, ndc,
        setting, modifiers, drug_unit: drugUnit, drug_unit_type: drugType,
        gross_cents: null, cash_cents: null, min_cents: null, max_cents: null, payer_rows: 0, inconsistent_fields: [],
        source_lines: [], source_line_count: 0,
        _v: { gross: new Set(), cash: new Set(), min: new Set(), max: new Set() },
      };
      items.set(key, acc);
    }
    acc.payer_rows++;
    acc.source_line_count++;
    if (acc.source_lines.length < 3) acc.source_lines.push(info.lines);
    acc._v.gross.add(r['standard_charge|gross'] ?? '');
    acc._v.cash.add(r['standard_charge|discounted_cash'] ?? '');
    acc._v.min.add(r['standard_charge|min'] ?? '');
    acc._v.max.add(r['standard_charge|max'] ?? '');
  }

  const out: HospitalItem[] = [];
  for (const acc of items.values()) {
    const one = (name: keyof Acc['_v']) => {
      const vals = [...acc._v[name]].filter((v) => v !== '');
      if (vals.length > 1) acc.inconsistent_fields.push(name);
      return vals.length === 1 ? parseMoneyToCents(vals[0]) : null;
    };
    acc.gross_cents = one('gross');
    acc.cash_cents = one('cash');
    acc.min_cents = one('min');
    acc.max_cents = one('max');
    const { _v, ...item } = acc;
    void _v;
    out.push(item);
  }
  out.sort((a, b) => a.hcpcs.localeCompare(b.hcpcs) || a.item_key.localeCompare(b.item_key));
  writeFileSync(`${OUT_DIR}/items.ndjson`, out.map((o) => JSON.stringify(o)).join('\n') + '\n');
  const summary = {
    parser_version: PARSER_VERSION, raw_path: RAW, raw_sha256: rawSha, meta,
    counts: {
      ...counts, items: out.length, distinct_hcpcs: new Set(out.map((o) => o.hcpcs)).size,
      items_with_inconsistent_payer_rows: out.filter((o) => o.inconsistent_fields.length).length,
    },
  };
  writeFileSync(`${OUT_DIR}/summary.json`, JSON.stringify(summary, null, 2) + '\n');
  console.log(JSON.stringify(summary.counts));
}

main().catch((e) => { console.error(e); process.exit(1); });
