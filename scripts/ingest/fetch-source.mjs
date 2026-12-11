#!/usr/bin/env node
// Bounded streaming download with redirect following, signature/length checks and incremental SHA-256.
// Usage: node scripts/ingest/fetch-source.mjs <url> <outfile> [--max-bytes N] [--expect csv|zip|json|pdf|txt]
// Run with NODE_USE_ENV_PROXY=1 behind a proxy. The vendor host serves the GoDaddy TLS Root CA - R1 chain;
// pass NODE_EXTRA_CA_CERTS=data/certs/gd_tls_root-r1.crt.pem (fetched from certs.godaddy.com, sha256 25:CF:3D:...:71:9F).
import { createWriteStream, mkdirSync, writeFileSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname } from 'node:path';

const [url, out, ...rest] = process.argv.slice(2);
if (!url || !out) { console.error('usage: fetch-source.mjs <url> <outfile> [--max-bytes N] [--expect kind]'); process.exit(2); }
const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : d; };
const maxBytes = Number(opt('--max-bytes', String(2 * 1024 ** 3)));
const expect = opt('--expect', '');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

const sigOk = (kind, head) => {
  const s = head.toString('latin1');
  if (/^\s*<(!doctype|html)/i.test(s)) return false; // HTML error page saved with wrong extension
  if (kind === 'zip') return head[0] === 0x50 && head[1] === 0x4b;
  if (kind === 'pdf') return s.startsWith('%PDF');
  if (kind === 'json') return /^\s*[[{]/.test(s.replace(/^﻿/, ''));
  if (kind === 'csv' || kind === 'txt') return !s.includes('\u0000');
  return true;
};

mkdirSync(dirname(out), { recursive: true });
const res = await fetch(url, { redirect: 'follow', headers: { 'user-agent': UA, accept: '*/*' } });
if (!res.ok) { console.error(`HTTP ${res.status} for ${url}`); process.exit(1); }
const declared = Number(res.headers.get('content-length') ?? NaN);
if (declared > maxBytes) { console.error(`declared length ${declared} exceeds max ${maxBytes}`); process.exit(1); }
const tmp = `${out}.part`;
const ws = createWriteStream(tmp);
const hash = createHash('sha256');
let n = 0, head = Buffer.alloc(0);
for await (const chunk of res.body) {
  const b = Buffer.from(chunk);
  if (head.length < 512) head = Buffer.concat([head, b]).subarray(0, 512);
  n += b.length;
  if (n > maxBytes) { ws.destroy(); console.error('exceeded max bytes'); process.exit(1); }
  hash.update(b);
  if (!ws.write(b)) await new Promise((r) => ws.once('drain', r));
}
await new Promise((r) => ws.end(r));
if (!Number.isNaN(declared) && declared !== n) { console.error(`length mismatch: declared ${declared} got ${n}`); process.exit(1); }
if (expect && !sigOk(expect, head)) { console.error(`signature check failed for expected ${expect}`); process.exit(1); }
renameSync(tmp, out);
const meta = {
  url, final_url: res.url, retrieved_utc: new Date().toISOString(), bytes: n,
  sha256: hash.digest('hex'), content_type: res.headers.get('content-type'),
  content_disposition: res.headers.get('content-disposition'), last_modified: res.headers.get('last-modified'),
};
writeFileSync(`${out}.meta.json`, JSON.stringify(meta, null, 2));
console.log(JSON.stringify(meta));
