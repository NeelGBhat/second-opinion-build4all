# Status

Updated: 2026-12-10 ~19:55 PST · branch `main`
Phase: 1 → 2 (data gate evaluated; engine next)

## Last verified
- `pnpm data:verify` → 12/12 PASS (40/40 source-row round trips, reproducible rebuild, Level II only)
- `pnpm typecheck` → pass
- Seed manifest `seed-ccb7b28bf56d`

## Data gate (Thu 23:59) — PASSED with caveat
43 codes have an unambiguous hospital gross + Medicare ASP payment limit in the same billing unit (threshold 40).
Caveat: OPPS Addendum B and NCCI hospital PTP are behind an AMA click-through → not downloaded. R9 and R3 abstain in the public build. See [[sources/coverage]].

## Running
- Extraction worker (background): lib/extraction, scripts/samples, public/vendor.

## Next command
`pnpm test` after writing tests/engine/*.test.ts (TDD), then lib/engine rules R1–R10.

## Owner-only steps
- Optional: accept the AMA license at cms.gov to enable local-only OPPS/PTP import (see docs/sources/medicare.md, ncci.md). Not needed for the public demo.
- Vercel: login status not yet checked.

## Paths
Vault: /Users/edge/Projects/second-opinion-build4all-AQ94Va/docs · seed: data/seed/ · raw (ignored): data/raw/
