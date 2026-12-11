# Plan: Phase 0–1 — scaffold, memory, hospital ingestion, engine skeleton

**Produced with**: ECC `/ecc:plan` (ecc@ecc 2.2.3, project scope), 2026-12-10 19:05 PST
**Complexity**: Large · **Confirmation gate**: waived by the owner's standing instruction to continue autonomously through the tested build.

## Summary
Fresh Next 16.5.1 scaffold exists. Build root memory, ingest the verified Washington Hospital MRF
(v3.0.0 tall CSV, 2026-11-23) into a normalized, license-filtered seed with a coverage matrix, and
lay down the typed schema + pure engine skeleton under Vitest.

## Patterns to mirror
No prior code in this repo (fresh project). Conventions established here: lib/ pure TS modules,
scripts/ingest/<family>/ Node scripts, tests/ Vitest `*.test.ts`, money in integer cents.

## Tasks
1. CLAUDE.md / AGENTS.md / docs vault (Home, status, Decisions, Sources, phase-0..7) — validate: files exist, Home < 250 words.
2. scripts/ingest/hospital/ingest.ts — stream CSV (csv-parse), keep source line numbers, group per CDM item, keep duplicates for ambiguity — validate: round-trip test on 20 sampled source lines.
3. Licensing filter: export only HCPCS Level II + revenue codes to public seed; CPT local-only — validate: data:verify asserts no /^\d{4}[0-9A-Z]$/ code in data/seed.
4. data:coverage — per-source counts, matched pairs, exclusions with reasons — validate: emits docs/sources/coverage.md.
5. lib/schema (Zod) + lib/engine skeleton + Vitest — validate: pnpm typecheck && pnpm test.

## Validation
pnpm typecheck && pnpm test && pnpm data:ingest && pnpm data:coverage && pnpm data:verify

## Risks
| Risk | Likelihood | Mitigation |
|---|---|---|
| CPT/NCCI redistribution not permitted | High | Public allowlist = HCPCS Level II; gated local import for CPT; synthetic rule fixtures clearly labelled |
| Ambiguous MRF rows (one code → many CDM items) | High | Keep all candidates; ambiguity → unchecked, never pick cheapest |
| OPPS packaging (status N) leaves few R9 pairs | Medium | Report true counts; R9 abstains |
| No Supabase login | High | Migrations + seed adapter; production verified via seed |
