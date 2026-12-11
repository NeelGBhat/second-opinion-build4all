# Status

Updated: 2026-12-10 20:45 PST · branch `main` · last verified commit `c6634ae`
Phase: 4 (Flow) done ~21 h before the Fri 18:00 gate; review fixes landed. Next: Phase 5 inclusion items, demo scripts, Supabase migrations, film kit.

## Last verified (20:40)
- `pnpm exec vitest run` → 13 files, 166 passed (includes tests/review adversarial 15)
- `pnpm eval` → 47/47; TP 29 FP 0 FN 0; abstentions 20/20; headline 47/47 (incl. V01–V07 review regressions)
- `pnpm lint` · `pnpm typecheck` · `pnpm build` → clean
- `pnpm test:e2e` → 11 passed on `next start`; same 11 passed against production (`E2E_BASE_URL=…`)

## Deployed
https://second-opinion-build4all.vercel.app (Vercel project `second-opinion-build4all`, CLI deploy, `vercel.json` pins framework nextjs; `.vercelignore` keeps data/raw, data/work out). Verified public with unauthenticated curl + Playwright.

## Data gate — PASSED with caveat
43 codes (ASP, not OPPS). R3/R9 abstain in public build; fixture-only eval. See [[sources/coverage]].

## Samples
A self-pay ED (headline $102.82; L3 qty 2→3 → $0) · B insured, reversal, clean · C partial page (R2 only). No CPT codes printed (licensing). Truth: `data/samples/*/expected.json`.

## Next
Read-aloud on letter · 200% zoom/reduced-motion pass · `demo:check|reset|local` · Supabase migrations + local Postgres RLS test (no dedicated project; don't link unrelated ones) · docs/demo film kit, screenshots, Playwright dry-run video.

## Owner-only steps
- Optional AMA license for local-only OPPS/PTP. Not needed for the demo.
- Supabase: only unrelated projects exist; a dedicated one is the owner's choice (may hit plan limits).

## Gotchas
- `node --import tsx` for TS scripts. Chromium, `next dev` (FSEvents) and Vercel CLI run outside the sandbox.
- Next 16 keeps prior routes hidden in the DOM (Activity): scope Playwright selectors.
- Verify every commit with `git show --stat`.
