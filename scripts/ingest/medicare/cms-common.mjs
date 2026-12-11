// Shared helpers for CMS Medicare/NCCI extraction scripts. No dependencies beyond Node built-ins and the
// system `unzip` binary. Everything here is deterministic: same input bytes -> same output bytes.
import { spawn } from 'node:child_process';
import { createReadStream, createWriteStream, mkdirSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname } from 'node:path';

/** Stream one archive member (exact name or unzip glob) to a Readable via `unzip -p`. */
export function unzipEntry(zipPath, entry) {
  const child = spawn('unzip', ['-p', zipPath, entry], { stdio: ['ignore', 'pipe', 'pipe'] });
  let err = '';
  child.stderr.on('data', (d) => { err += d; });
  child.on('close', (code) => {
    if (code !== 0) child.stdout.destroy(new Error(`unzip -p ${zipPath} ${entry} exited ${code}: ${err.trim()}`));
  });
  return child.stdout;
}

/** List archive member names (`unzip -Z1`). */
export async function listZip(zipPath) {
  const child = spawn('unzip', ['-Z1', zipPath], { stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  for await (const c of child.stdout) out += c;
  const code = await new Promise((r) => child.on('close', r));
  if (code !== 0) throw new Error(`unzip -Z1 ${zipPath} exited ${code}`);
  return out.split('\n').map((s) => s.trim()).filter(Boolean);
}

/**
 * RFC4180-ish record parser over a byte stream (latin1 decoded so stray 0xAE "(R)" bytes never throw).
 * Handles quoted fields with embedded delimiters/newlines and CRLF. Yields arrays of strings.
 */
export async function* delimitedRecords(readable, delimiter = ',') {
  let field = '', row = [], inQuotes = false, pendingQuote = false;
  for await (const chunk of readable) {
    const s = Buffer.from(chunk).toString('latin1');
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (inQuotes) {
        if (pendingQuote) {
          pendingQuote = false;
          if (ch === '"') { field += '"'; continue; }
          inQuotes = false; // closing quote; fall through to unquoted handling of ch
        } else if (ch === '"') { pendingQuote = true; continue; } else { field += ch; continue; }
      }
      if (ch === '"' && field === '') { inQuotes = true; continue; }
      if (ch === delimiter) { row.push(field); field = ''; continue; }
      if (ch === '\r') continue;
      if (ch === '\n') { row.push(field); yield row; row = []; field = ''; continue; }
      field += ch;
    }
  }
  if (pendingQuote) inQuotes = false;
  if (field !== '' || row.length) { row.push(field); yield row; }
}

/**
 * Licensing class for a HCPCS/CPT code string. Only `hcpcs_level_ii` rows are candidates for public export;
 * CPT (AMA) and CDT (ADA, D-codes) rows are local-only.
 */
export function codeClass(code) {
  const c = String(code).trim().toUpperCase();
  if (/^D\d{4}$/.test(c)) return 'cdt_ada';
  if (/^[A-CE-V]\d{4}$/.test(c)) return 'hcpcs_level_ii';
  if (/^\d{4}[0-9AFMTU]$/.test(c)) return 'cpt_ama';
  return 'unknown';
}

export async function sha256File(path) {
  const h = createHash('sha256');
  for await (const c of createReadStream(path)) h.update(c);
  return h.digest('hex');
}

/** Write rows as NDJSON atomically (tmp + rename) so a failed run never leaves a half file. */
export async function writeNdjson(outPath, rows) {
  mkdirSync(dirname(outPath), { recursive: true });
  const tmp = `${outPath}.tmp`;
  const ws = createWriteStream(tmp);
  let n = 0;
  for await (const r of rows) {
    if (!ws.write(`${JSON.stringify(r)}\n`)) await new Promise((res) => ws.once('drain', res));
    n++;
  }
  await new Promise((res, rej) => ws.end((e) => (e ? rej(e) : res())));
  renameSync(tmp, outPath);
  return n;
}

export const num = (s) => {
  const t = String(s ?? '').trim().replace(/[$,]/g, '');
  if (t === '') return null;
  const v = Number(t);
  return Number.isFinite(v) ? v : null;
};

export function arg(argv, name, fallback) {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : fallback;
}
