# Status

Updated: 2026-12-10 22:05 PST · branch `main`
**Release:** `55e2198` (implementation `afe0c56` + eval report), deployed to production and verified.
Phase: 7 (film and handoff) ready, ~44 h before the Sat 18:30 internal target. Remaining work is the owner's (below).

## Last verified at the release (22:00)
- `pnpm lint` · `pnpm typecheck` · `pnpm build` → clean
- `pnpm exec vitest run` → 14 files, 174 passed
- `pnpm eval` → 47/47; TP 29 FP 0 FN 0; abstentions 20/20; headline 47/47; dataset d1c7af73f74710e9
- `pnpm eval:extract` → PDF text 21/21 rows, all fields exact; OCR (PNG and scanned PDF) 21/21 rows, codes/dates/prices/amounts 21/21, quantity 20/21 (B's credit `-1` read as `1`; R4 abstains)
- `pnpm test:e2e` → 13 passed on `next start`; 13 passed against production (`E2E_BASE_URL=https://second-opinion-build4all.vercel.app`)
- `pnpm demo:check --url=https://second-opinion-build4all.vercel.app` → 48/48
- `pnpm db:verify-local` → 29/29 (postgres:17, Supabase roles emulated)
- Clean clone + `pnpm install --frozen-lockfile`, no `.env` → typecheck, 174 tests, eval 47/47, build OK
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
