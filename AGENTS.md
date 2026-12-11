# AGENTS.md — entry points for coding agents (Codex, Cursor, Antigravity, …)

The canonical project memory is `CLAUDE.md` (product, rules R1–R10, licensing, clock, cut order).
Read in this order and nothing else until needed: `CLAUDE.md` → `docs/Home.md` → `docs/status.md` → current `docs/phase-N.md`.

- Package manager: pnpm only (`pnpm install --frozen-lockfile`). Node ≥ 24 LTS.
- Checks: `pnpm lint && pnpm typecheck && pnpm test && pnpm eval && pnpm build && pnpm test:e2e && pnpm demo:check`.
- Pure engine in `lib/engine` must stay deterministic; money in integer cents.
- Synthetic data only. CPT/NCCI rows are local-only unless `data/seed/manifest.json` allowlists them.
- Never commit `.env*`, `data/raw/`, credentials, or patient-like data.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
