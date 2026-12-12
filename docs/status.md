# Status

Updated: 2026-12-12 12:15 PST · `main` at 1adf501 plus docs, deployed on the owner's request (after feature freeze, owner's call)
**Production:** https://second-opinion-build4all.vercel.app (CLI deploy from the working tree)
- Added Dec 12: `/prices` (search the hospital's published HCPCS Level II rows), `/request` (EN/ES letter asking for an
  itemized statement), a plain-language column guide on `/confirm`, links from home, upload and footer.
- Production: `E2E_BASE_URL=… pnpm test:e2e` → 16 passed; `pnpm demo:check --url=…` → 48/48
- Local (`next start`): lint, typecheck, build clean; vitest 180/180; eval 47/47 (TP 29, FP 0, FN 0; abstentions 20/20);
  e2e 16/16; demo:check 48/48; `pnpm data:verify` passed
- Redesign 4 (Dec 11): Public Sans everywhere, pointer effects removed, sourced impact figures, before-you-call list
- Film stills and example letters recaptured from production; screenshots 15 and 16 added; Devpost draft updated
- Not done: film-kit narration was not re-timed for the optional `/prices` beat

## Redesign 3 verified locally (`next start`, 03:00)
- lint · typecheck · build clean; vitest 174/174; eval 47/47; e2e 14/14; demo:check 39/39
- Rendered AA contrast scan: no failures on all 6 routes
- Browser: 1440 / 390 px, full flow, no console errors, no sideways scroll; reduced motion leaves canvases still
- AI-tell audits: docs/design/ai-tells-writing.md, docs/design/ai-tells-visual.md
- Film stills in docs/demo predate this look: recapture with `pnpm demo:capture`

## Last verified at release 55e2198 (22:00)
- `pnpm lint` · `pnpm typecheck` · `pnpm build` → clean
- `pnpm exec vitest run` → 14 files, 174 passed
- `pnpm eval` → 47/47; TP 29 FP 0 FN 0; abstentions 20/20; headline 47/47; dataset d1c7af73f74710e9
- `pnpm eval:extract` → PDF text 21/21 exact; OCR quantity 20/21 (R4 abstains on the miss)
- `pnpm test:e2e` → 13 passed on `next start`; 13 passed against production (`E2E_BASE_URL=https://second-opinion-build4all.vercel.app`)
- `pnpm demo:check --url=https://second-opinion-build4all.vercel.app` → 48/48
- `pnpm db:verify-local` → 29/29 (postgres:17, Supabase roles emulated)
- Reflow at 320 px: no sideways scroll on any page (e2e). No animations; reduced-motion guard in globals.css.

## Deployed
https://second-opinion-build4all.vercel.app (Vercel project `second-opinion-build4all`, CLI deploy from the working tree at `55e2198`). Public, no sign-in, no keys.

## Data
Hospital MRF 4,029 HCPCS L2 items · ASP 266 · MUE 419 · PTP/OPPS 0 (AMA gate; R3/R9 abstain). See [[sources/coverage]].

## Film kit
`docs/demo/` — start at `HANDOFF.md` and `FILMING-CARD.md`. Dry run: `pnpm demo:capture --video` → `docs/demo/dry-run.webm` (ignored).

## Next (owner)
Record narration + screen (FILMING-CARD) · align `CAPTIONS.srt` · upload video · fill and submit `DEVPOST.md` (deadline Sat Dec 12 20:00 PST). Optional: public repo decision (CPT numbers in tests), dedicated Supabase project, AMA license.

## Gotchas
- `node --import tsx` for TS scripts. Chromium, `next dev`/`next start`, Docker, `say` and Vercel CLI run outside the sandbox.
- Next 16 keeps prior routes hidden in the DOM (Activity): scope Playwright selectors.
- Verify every commit with `git show --stat`.
