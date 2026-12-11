# Status

Updated: 2026-12-10 19:35 PST · branch `main` · last verified commit: see `git log -1` (samples commit)
Phase: 2 done → 3 (UI flow). Ahead of Fri 12:00 rules+intake gate.

## Last verified (19:33)
- `pnpm exec vitest run` → 9 files, 135 passed (engine 48, i18n 4, extraction 56, confirm 14, samples 13)
- `pnpm eval` → 40/40 synthetic bills; TP 24 FP 0 FN 0; abstentions 14/14; headline exact 40/40 (reports/eval/latest.md)
- `pnpm samples:cache` → A/B/C PDF-text round trip exact
- `pnpm data:verify` → 12/12 PASS · seed `seed-ccb7b28bf56d`

## Data gate — PASSED with caveat
43 codes with unambiguous hospital gross + Medicare ASP in the same unit (≥40). OPPS Addendum B / NCCI PTP behind AMA click-through → R9 and R3 abstain in the public build; covered by fixture-based eval cases only. See [[sources/coverage]].

## Samples
A self-pay ED (headline $102.82; demo edit L3 qty 2→3 → $0) · B insured, clean · C partial page (R2 only). Truth in `data/samples/*/expected.json`, hand-declared.

## Next
UI: app/{page,upload,confirm,results,letter,about-the-data}, in-memory store, /api/analyze (samples allowlist) + parity test, then Playwright e2e.

## Owner-only steps
- Optional: accept AMA license at cms.gov for local-only OPPS/PTP (docs/sources/medicare.md, ncci.md). Not needed for the demo.
- Vercel login not yet checked.

## Gotchas
- Run TS scripts with `node --import tsx` (tsx CLI IPC fails in sandbox). Chromium render must run outside the sandbox.
- Verify every commit with `git show --stat` (a stale pathspec once aborted `git add`; repaired by a follow-up commit).

## Paths
Vault: /Users/edge/Projects/second-opinion-build4all-AQ94Va/docs · seed: data/seed/ · samples: data/samples/ · raw (ignored): data/raw/
