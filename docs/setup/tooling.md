# Tooling and skills (verified 2026-12-10 19:00 PST)

| Item | Version / scope | Evidence |
|---|---|---|
| Node / pnpm | v26.12.0 / 11.28.6 | `node -v`, `pnpm -v` |
| Next / React / TS | 16.5.1 / 19.3.1 / 5.9.3 | package.json (exact pins) |
| ECC plugin | ecc@ecc 2.2.3, project + user scope, enabled | `claude plugin list`; `ecc:*` skills listed in session |
| ECC caveat | plugin package.json overrides prevented its own npm deps installing | slash-workflows are markdown prompts; `/ecc:plan` verified working |
| frontend-design | anthropics/skills@c82f95bc9d46711013adb11f692bcd915f559ce0 | byte-identical to upstream (`diff -rq`), not reinstalled |
| webapp-testing | same revision | byte-identical, not reinstalled |
| DuckDB / Ollama / Supabase CLI | not installed | streaming csv-parse used; local vision adapter skipped; SQL migrations + seed fallback |
| Vercel CLI | 59.0.0 | auth status recorded in [[status]] |

## Job → skill map (output path when used)
| Job | Skill / workflow | Output |
|---|---|---|
| Phase planning | ECC `/ecc:plan` | `docs/plans/phase-0-1.plan.md` |
| Billing engine | ECC `tdd-workflow` | `tests/engine/*.test.ts` (tests written before rules) |
| Receipt/results UI | `.claude/skills/frontend-design` | `app/results/*`, notes in [[Decisions]] |
| Browser QA | `.claude/skills/webapp-testing` (Playwright TS per brief) | `e2e/*.spec.ts`, `reports/e2e/` |
| Review | ECC code-review / security-review | `docs/reviews/` |
