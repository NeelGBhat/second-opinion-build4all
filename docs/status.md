# Status

Updated: 2026-12-10 23:40 PST · branch `redesign/clinical` (head 3e78f18; not merged, not deployed)
**Production:** still release `55e2198` (old worksheet look). **Redesign 2** "clinical" (owner's pasted design language)
replaces the highlighter branch; verified locally; merging to `main` and redeploying waits for the owner's go-ahead.

## Redesign 2 verified locally (`next start`, 23:35)
- lint · typecheck · build clean; vitest 174/174; eval 47/47; e2e 14/14; demo:check 39/39
- Browser: 1440 / 390 / 320 px, EN + ES full flow, print = letter only, no console errors, no sideways scroll
- Astryx packages removed (runtime unused); DESIGN.md + .impeccable/design.json re-recorded for the new world
- Film stills in docs/demo predate this look: recapture with `pnpm demo:capture` after merge
- After merge + deploy: rerun `E2E_BASE_URL=… pnpm test:e2e` and `pnpm demo:check --url=…`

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
