#!/usr/bin/env node
/**
 * Self-host the browser extraction assets under public/vendor/ (no CDN at runtime):
 *   pdfjs/pdf.worker.min.mjs + pdfjs/wasm/*      (from pdfjs-dist, same version as the main bundle)
 *   tesseract/worker.min.js                       (from tesseract.js)
 *   tesseract/core/tesseract-core-*-lstm.wasm.js  (from tesseract.js-core; LSTM-only variants, wasm embedded)
 *   tesseract/lang/eng.traineddata.gz             (@tesseract.js-data/eng 4.0.0_best_int — tesseract.js 7's
 *                                                   default for OEM.LSTM_ONLY; downloaded from the npm registry
 *                                                   and checked against the pinned sha512 integrity)
 *   licenses/*                                    (Apache-2.0 / MIT / BSD texts shipped with each package)
 *   VENDOR.json                                   (versions, sizes, sha256)
 *
 * Idempotent: files are only rewritten when their bytes differ; the language tarball is only
 * downloaded when the extracted file is missing or does not match its recorded hash.
 * Network: registry.npmjs.org (only when eng.traineddata.gz is missing).
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'public', 'vendor');
const require = createRequire(path.join(ROOT, 'package.json'));

const ENG = {
  name: '@tesseract.js-data/eng',
  version: '1.0.0',
  tarball: 'https://registry.npmjs.org/@tesseract.js-data/eng/-/eng-1.0.0.tgz',
  integrity: 'sha512-mbTumm6KQPUHyzTPQaF3ObXYnx0SqqfV2nabqFVQBwD6Kl7PhGSLSzOlfFTWy0P3BjghaSKA2W9GB19Jk+ZcTg==',
  member: 'package/4.0.0_best_int/eng.traineddata.gz',
};

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const pkgDir = (name, from = require) => path.dirname(from.resolve(`${name}/package.json`));
const pkgVersion = (dir) => JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8')).version;

const files = [];
let changed = 0;

function put(rel, buf, source) {
  const dest = path.join(OUT, rel);
  mkdirSync(path.dirname(dest), { recursive: true });
  const same = existsSync(dest) && sha256(readFileSync(dest)) === sha256(buf);
  if (!same) { writeFileSync(dest, buf); changed++; }
  files.push({ path: `vendor/${rel}`, source, bytes: buf.length, sha256: sha256(buf) });
}

function copy(fromDir, fromRel, toRel, sourceLabel) {
  const buf = readFileSync(path.join(fromDir, fromRel));
  put(toRel, buf, `${sourceLabel}/${fromRel}`);
}

/** Minimal ustar reader: returns { name → Buffer } for regular files. */
function untar(buf) {
  const out = new Map();
  let off = 0;
  while (off + 512 <= buf.length) {
    const header = buf.subarray(off, off + 512);
    if (header.every((b) => b === 0)) break;
    const str = (a, b) => header.subarray(a, b).toString('utf8').replace(/\0.*$/s, '');
    const name = str(0, 100);
    const prefix = str(345, 500);
    const size = parseInt(str(124, 136).trim() || '0', 8);
    const type = String.fromCharCode(header[156] || 48);
    const full = prefix ? `${prefix}/${name}` : name;
    if (type === '0' || type === '\0') out.set(full, buf.subarray(off + 512, off + 512 + size));
    off += 512 + Math.ceil(size / 512) * 512;
  }
  return out;
}

async function ensureEng() {
  const rel = 'tesseract/lang/eng.traineddata.gz';
  const dest = path.join(OUT, rel);
  const manifestPath = path.join(OUT, 'VENDOR.json');
  const prior = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : null;
  const recorded = prior?.files?.find((f) => f.path === `vendor/${rel}`);
  const licRel = 'licenses/tesseract.js-data-eng-NOTICE.txt';
  const licDest = path.join(OUT, licRel);
  if (recorded && existsSync(dest) && sha256(readFileSync(dest)) === recorded.sha256 && existsSync(licDest)) {
    put(rel, readFileSync(dest), recorded.source);
    put(licRel, readFileSync(licDest), `generated from ${ENG.name}@${ENG.version}/package/package.json`);
    return;
  }
  console.log(`downloading ${ENG.tarball}`);
  const res = await fetch(ENG.tarball);
  if (!res.ok) throw new Error(`download failed: ${res.status} ${ENG.tarball}`);
  const tgz = Buffer.from(await res.arrayBuffer());
  const got = `sha512-${createHash('sha512').update(tgz).digest('base64')}`;
  if (got !== ENG.integrity) throw new Error(`integrity mismatch for ${ENG.name}@${ENG.version}: ${got}`);
  const entries = untar(gunzipSync(tgz));
  const data = entries.get(ENG.member);
  if (!data) throw new Error(`${ENG.member} not found in tarball (have: ${[...entries.keys()].join(', ')})`);
  if (!(data[0] === 0x1f && data[1] === 0x8b)) throw new Error('eng.traineddata.gz is not gzip data');
  put(rel, Buffer.from(data), `${ENG.name}@${ENG.version}/${ENG.member.replace(/^package\//, '')}`);
  // The package ships no LICENSE file; record its declared license and the upstream data source.
  const pkgJson = entries.get('package/package.json');
  const notice = [
    `${ENG.name}@${ENG.version} — ${ENG.member.replace(/^package\//, '')}`,
    `Tarball: ${ENG.tarball} (${ENG.integrity})`,
    'Package license field (package.json below): MIT.',
    'The traineddata itself is Tesseract tessdata (https://github.com/tesseract-ocr/tessdata_best), licensed under',
    'the Apache License 2.0; full text in tesseract.js-LICENSE.txt in this folder.',
    '',
    '--- package/package.json (verbatim) ---',
    pkgJson ? Buffer.from(pkgJson).toString('utf8') : '(missing)',
    '',
  ].join('\n');
  put(licRel, Buffer.from(notice), `generated from ${ENG.name}@${ENG.version}/package/package.json`);
}

async function main() {
  const pdfjsDir = pkgDir('pdfjs-dist');
  const tessDir = pkgDir('tesseract.js');
  const coreDir = pkgDir('tesseract.js-core', createRequire(path.join(tessDir, 'package.json')));
  const versions = {
    'pdfjs-dist': pkgVersion(pdfjsDir),
    'tesseract.js': pkgVersion(tessDir),
    'tesseract.js-core': pkgVersion(coreDir),
    [ENG.name]: ENG.version,
  };
  const pv = `pdfjs-dist@${versions['pdfjs-dist']}`;
  const tv = `tesseract.js@${versions['tesseract.js']}`;
  const cv = `tesseract.js-core@${versions['tesseract.js-core']}`;

  // PDF.js worker must match the main-thread pdfjs-dist version exactly.
  copy(pdfjsDir, 'build/pdf.worker.min.mjs', 'pdfjs/pdf.worker.min.mjs', pv);
  for (const f of ['openjpeg.wasm', 'openjpeg_nowasm_fallback.js', 'jbig2.wasm', 'jbig2_nowasm_fallback.js', 'qcms_bg.wasm']) {
    copy(pdfjsDir, `wasm/${f}`, `pdfjs/wasm/${f}`, pv);
  }
  copy(pdfjsDir, 'LICENSE', 'licenses/pdfjs-dist-LICENSE.txt', pv);
  for (const f of ['LICENSE_OPENJPEG', 'LICENSE_PDFJS_OPENJPEG', 'LICENSE_JBIG2', 'LICENSE_PDFJS_JBIG2', 'LICENSE_QCMS', 'LICENSE_PDFJS_QCMS']) {
    copy(pdfjsDir, `wasm/${f}`, `licenses/pdfjs-wasm-${f}.txt`, pv);
  }

  copy(tessDir, 'dist/worker.min.js', 'tesseract/worker.min.js', tv);
  copy(tessDir, 'dist/worker.min.js.LICENSE.txt', 'licenses/tesseract.js-worker-bundled-LICENSES.txt', tv);
  copy(tessDir, 'LICENSE.md', 'licenses/tesseract.js-LICENSE.txt', tv);
  // OEM.LSTM_ONLY → the worker picks one of these three by feature detection (relaxed SIMD → SIMD → plain).
  for (const f of ['tesseract-core-relaxedsimd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-lstm.wasm.js']) {
    copy(coreDir, f, `tesseract/core/${f}`, cv);
  }
  copy(coreDir, 'LICENSE', 'licenses/tesseract.js-core-LICENSE.txt', cv);

  await ensureEng();

  files.sort((a, b) => a.path.localeCompare(b.path));
  const manifest = {
    generated_by: 'scripts/vendor/copy-vendor.mjs',
    versions,
    notes: [
      'Served same-origin; no CDN is contacted at runtime.',
      'eng.traineddata.gz is tessdata 4.0.0_best_int as packaged by @tesseract.js-data/eng (tesseract.js 7 default for LSTM-only). Upstream data license: Apache-2.0 (tesseract-ocr/tessdata).',
    ],
    total_bytes: files.reduce((s, f) => s + f.bytes, 0),
    files,
  };
  const manifestBuf = Buffer.from(JSON.stringify(manifest, null, 2) + '\n');
  const mPath = path.join(OUT, 'VENDOR.json');
  if (!existsSync(mPath) || sha256(readFileSync(mPath)) !== sha256(manifestBuf)) { writeFileSync(mPath, manifestBuf); changed++; }
  console.log(`vendor: ${files.length} files, ${(manifest.total_bytes / 1024 / 1024).toFixed(2)} MB, ${changed} written`);
}

main().catch((e) => { console.error(e); process.exit(1); });
