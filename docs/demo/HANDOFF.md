# Handoff

**Project:** `/Users/edge/Projects/second-opinion-build4all-AQ94Va` · branch `main` · release commit `55e2198`
(the public site was deployed from it; later commits are docs only, see `git log`).
**Public site:** https://second-opinion-build4all.vercel.app (Vercel project `second-opinion-build4all`; no sign-in;
works in an incognito window; no API keys anywhere).
**Obsidian vault:** open `/Users/edge/Projects/second-opinion-build4all-AQ94Va/docs` with "Open folder as vault".

## Launch and reset (from the repo root)
```
pnpm install            # once, on a clean checkout
pnpm demo:local         # builds if needed, prints the URL, serves http://localhost:3000
pnpm demo:reset         # republishes sample files, clears test output; reload the browser tab to clear the app
pnpm demo:check         # fixtures, film kit, data allowlist, sample results, eval numbers; add --url=<site> to probe it
pnpm demo:capture       # re-shoots docs/demo/screenshots + letter PDFs (needs demo:local running); --video for the dry run
```
Nothing is stored between visits: a reload is a full reset of the app.

## What runs where (honest mode matrix)
| Mode | Public site | `pnpm demo:local` | Notes |
|---|---|---|---|
| Sample bills A/B/C | ✅ | ✅ | Open from a saved reading of their PDF text (`data/samples/*/extraction.json`); checks run fresh |
| Your own text PDF | ✅ live in browser | ✅ | PDF.js text layer |
| Scan / photo | ✅ live in browser | ✅ | Tesseract.js OCR + digits-only re-read of empty quantity cells; ~1–1.5 s/page on this Mac |
| Type it in | ✅ | ✅ | Manual entry |
| Local vision model (Ollama) | ❌ not built | ❌ | Cut-order item 1 |
| Hosted AI extraction (Fable/Gemini) | ❌ not built | ❌ | None; no keys needed |
| Read-aloud | ✅ device voices only | ✅ | Depends on the viewer's OS voices; not in the film |
| Reference data | Bundled seed | Bundled seed | `data/seed/reference-snapshot.json`, manifest `data/seed/manifest.json` |
| Supabase | ❌ not connected | ❌ | Migrations + seed verified on local Postgres 17 (`pnpm db:verify-local` 29/29); no hosted project linked |
| `/api/analyze` | ✅ samples only | ✅ | Same engine, strict schema, 16 KB cap; the UI does not need it |

| Reference | Coverage in the public build | Rules |
|---|---|---|
| Washington Hospital standard charges (file dated Nov 23, 2026; 523,835 rows) | 4,029 outpatient items, 451 HCPCS Level II codes (291 with one unambiguous gross/cash price) | R5 gross charge, R6 cash price, R7 negotiated max (insured only) |
| CMS ASP payment limits, Oct 2026 | 266 rows | R9 context only (packaging unknown → abstains) |
| CMS NCCI MUE, outpatient hospital, Q4 2026 | 419 rows | R2 |
| NCCI PTP code pairs | 0 (AMA license gate) | R3 abstains |
| OPPS Addendum B | 0 (AMA license gate) | R9 abstains |
| CPT/CDT | local-only, never shipped | lines with CPT are "couldn't check" |

## Verified at release (commands and actual results)
See `docs/status.md` → "Last verified" for the exact outputs at the release commit: lint, typecheck, unit tests,
`pnpm eval` (47/47 pass, 29 expected questions, 0 false alarms, 0 missed, abstentions 20/20, headline 47/47),
`pnpm eval:extract` (PDF text 21/21 rows exact; OCR 21/21 rows, quantity 20/21 on PNG and scan), Playwright e2e on
`next start` and against the public site, `pnpm build`, `pnpm demo:check` (local and `--url`), `pnpm db:verify-local`.
All evaluation bills are synthetic; none of these numbers is real-world accuracy.

## Film kit (`docs/demo/`)
| File | What |
|---|---|
| `FILMING-CARD.md` | One page: setup, exact clicks, zoom, mic, stop point, fallback per dependency |
| `RUN-OF-SHOW.md` | Beat-by-beat picture, action and fallback |
| `NARRATION.md` | 326 spoken words, first person; ★ lines carry the honesty limits |
| `CAPTIONS.srt` | 39 cues in the beat windows; realign to your final voice track |
| `DEVPOST.md` | Submission draft; bracketed owner fields |
| `CREDITS.md` | Libraries with versions and licenses, data, AI tools and roles |
| `screenshots/01–14*.png` | Real captures of this release (1920×1080; 14 is 390 px mobile); `07-receipt-source-crop.png` is the source receipt |
| `screenshots/15-price-lookup.png`, `16-itemized-request.png` | The two tools added Dec 12: price lookup and the itemized bill request letter |
| `architecture.svg` | One-slide architecture |
| `eval-excerpt.md` | Measured `pnpm eval` excerpt with its caveat |
| `letter-example-en.pdf`, `letter-example-es.pdf` | Print-ready example letters (sample A) |
| `dry-run.webm` | Silent Playwright rehearsal (not committed; regenerate with `pnpm demo:capture --video`) |
Stable fixture downloads: `/samples/{A,B,C}/bill.pdf`, `bill-scan.pdf`, `preview.png` on the site (same bytes as
`public/samples/`; hashes checked by `pnpm demo:check`).

## Owner checklist (Neel)
1. **Sign-ins:** none needed for the site or the film. Vercel and GitHub are already logged in on this Mac; nothing
   was submitted, emailed, bought or changed in billing.
2. **Narration:** read `NARRATION.md` aloud once with a timer; keep the ★ sentences; record (FILMING-CARD).
3. **Captions:** load `CAPTIONS.srt` in your editor and nudge cues to your voice track; export with the video.
4. **Video:** ≤ 3:00, 1920×1080, upload to YouTube/Vimeo (public or unlisted, per the rules).
5. **Devpost:** fill the bracketed fields in `DEVPOST.md` (inspiration, what you learned, confirm the Fable/ChatGPT
   roles), paste, add screenshots, video link and site URL, then submit yourself. Deadline Sat Dec 12, 8:00 PM PST.
6. **Repository (optional):** if you make it public, first decide about CPT numbers in tests and eval cases
   (see `docs/Decisions.md` → "Sample bills print no CPT codes"); nothing licensed is in the site bundle.
7. **Supabase (optional):** a dedicated project would let the seed live in a database (`supabase/migrations`,
   `supabase/seed.sql`); not needed. Don't use an existing project for this.
8. **AMA license (optional):** only needed to add PTP/OPPS checks locally; never ship CPT publicly without it.
