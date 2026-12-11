# Credits, licenses and AI use

## Runtime libraries (shipped to the browser or server)
| Package | Version | License | Role |
|---|---|---|---|
| next | 16.5.1 | MIT | App framework (App Router, static pages, one API route) |
| react / react-dom | 19.3.1 | MIT | UI |
| zod | 4.6.7 | MIT | Schemas for bills, references and the API request |
| pdfjs-dist | 6.5.438 | Apache-2.0 | Reads the text layer of PDF bills in the browser; worker and WASM decoders served from the site (`public/vendor/pdfjs`; third-party WASM licenses in `public/vendor/licenses/`) |
| tesseract.js / tesseract.js-core | 7.0.0 / 7.0.0 | Apache-2.0 | OCR for scans and photos, in the browser |
| @tesseract.js-data/eng (tessdata `eng` 4.0.0_best_int) | 1.0.0 | Apache-2.0 (tesseract-ocr/tessdata) | English OCR model, served from the site |
| Public Sans, Source Serif 4 (via `next/font`, self-hosted at build) | — | SIL Open Font License 1.1 | Typefaces |

## Build and test tools
| Package | Version | License |
|---|---|---|
| typescript | 5.9.3 | Apache-2.0 |
| tailwindcss, @tailwindcss/turbopack | 4.3.3 | MIT |
| vitest | 5.1.2 | MIT |
| @playwright/test | 1.65.2 | Apache-2.0 |
| eslint / eslint-config-next | 10.16.0 / 16.5.1 | MIT |
| tsx | 4.23.15 | MIT |
| csv-parse | 7.0.3 | MIT |
| @types/node, @types/react, @types/react-dom | 24.19.4, 19.3.3, 19.3.0 | MIT |
| postgres:17-alpine (Docker image, local verification only) | 17 | PostgreSQL License |

Exact versions are pinned in `package.json` / `pnpm-lock.yaml`. License texts ship in `node_modules/<pkg>/LICENSE`;
vendored browser assets and their licenses are listed with SHA-256 in `public/vendor/VENDOR.json`.

## Data (URLs and retrieval times: `docs/Sources.md`; SHA-256 per file: `data/seed/manifest.json`)
- **Washington Hospital standard charges** (Washington Township Hospital District, CMS HPT v3.0.0 file, last updated
  Nov 23, 2026), published by the hospital under 45 CFR 180. The public build includes only HCPCS Level II rows.
- **CMS Medicare Part B ASP payment limits**, October 2026 (U.S. government work).
- **CMS NCCI Medically Unlikely Edits**, facility outpatient hospital, Q4 2026 (U.S. government work; CPT rows excluded).
- Not used: CPT/CDT codes or descriptors (AMA/ADA licenses), NCCI code-pair (PTP) and OPPS Addendum B files (download
  requires accepting the AMA CPT license, which was not accepted on the owner's behalf).
- Sample bills A, B and C and all 47 evaluation bills are synthetic and project-authored. They name Washington Hospital
  only so prices can be matched, and each page says "SYNTHETIC EXAMPLE — NOT ISSUED BY HOSPITAL".

## AI tools and their roles
- **Claude Code (Claude Opus 5.5, Anthropic)**: wrote the code, tests, data scripts, synthetic samples, evaluation cases,
  docs and this film kit from Neel's written brief, and ran the checks, browser tests and deployment commands. A separate
  Claude review agent did an adversarial false-positive review; its 7 failure cases became evaluation cases V01–V07.
- **Fable and ChatGPT**: planning (the project brief). *(Owner: confirm the exact roles in your own words.)*
- Claude Code plugins/skills used while building: ECC (planning/TDD/review workflows), `frontend-design` and
  `webapp-testing` from anthropics/skills@c82f95b (Apache-2.0; `.claude/skills/*/LICENSE.txt`).
- **No AI runs in the app.** Reading a bill uses PDF.js text extraction or Tesseract OCR (an LSTM text recognizer);
  every check is deterministic TypeScript. No bill content is sent to any AI service.

## Borrowed assets
None beyond the libraries, fonts, OCR model and public data files above. Icons, illustrations, layout and copy are
original to this project.
