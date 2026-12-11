# Phase 1 — Data (gate Thu Dec 10 23:59 PST)
Do: fetch/parse/normalize/license-audit/seed. `pnpm data:ingest`, `data:coverage`, `data:verify`.
Verify: source-row round trip, reproducible seed hash, coverage gate (≥40 distinct codes w/ unambiguous hospital price + compatible Medicare ref), missing values, no join inflation, RLS/grants audit.
Exit: commit permitted snapshots, migrations, manifest, active mode. Fewer than 40 → limited pilot, say so everywhere. Never fabricate rows.
