# Second Opinion — BUILD 4 ALL (Dec 5–12, 2026)

Patient-side worksheet: read a synthetic itemized outpatient hospital bill, let the patient correct the
transcription, run deterministic checks against dated public references, show exactly how each finding
was obtained, and produce an editable inquiry letter + short call script (EN/ES).
Audience: self-pay patients and families reviewing outpatient facility bills; insured patients can check arithmetic.
Signature moment: edit one quantity → rerun → finding, receipt, dollar figure and letter update together.
Full brief: `BUILD-BRIEF.md` (do not auto-load; rg it for specifics).

## Resume protocol (six lines)
1. Read this file, `docs/Home.md`, `docs/status.md`. Nothing else yet.
2. `git status && git log --oneline -5`; compare with status "last verified commit".
3. Open only the current phase card `docs/phase-N.md` and files the next command touches.
4. Retrieve with `rg` (code, decision titles in docs/Decisions.md, source IDs in docs/Sources.md).
5. Re-run the "last passing command" from status before changing anything.
6. After a milestone, failed gate or handoff: update docs/status.md (<400 words) and commit it.

## Clock (America/Los_Angeles; check `TZ=America/Los_Angeles date`, never backdate commits)
- Data gate: Thu Dec 10 23:59 · Rules + intake: Fri Dec 11 12:00 · Flow: Fri 18:00
- Feature freeze: Fri Dec 11 23:00 · Hardening: Sat 12:00 · Video edited by Sat 15:00
- Internal submission target Sat Dec 12 18:30 · Devpost deadline Sat Dec 12 20:00 PST (verified on devpost 2026-12-10).
- If a gate has passed, enter its fallback immediately. After the deadline, label results "post-event build".

## Hard rules
- Synthetic documents only. No patient identifiers, accounts, patient DB, EOB parsing, payments, sent messages, saved histories, telemetry, localStorage/IndexedDB of user content, URL serialization of bill data.
- No claims of fraud, entitlement, actual savings, HIPAA compliance or verified real-world accuracy. "Amount to ask about", never "overcharge".
- Never fabricate reference rows, scores, quotes or testimonials. Unknown is a first-class state.
- Licensing: CPT codes/descriptors (AMA) and NCCI/Addendum rows containing CPT are LOCAL-ONLY unless permission is verified. Public seed, browser bundle and receipts carry only the allowlist in `data/seed/manifest.json` (HCPCS Level II + revenue codes + project-authored synthetic fixtures marked SYNTHETIC). Never accept third-party terms on Neel's behalf.
- Hospital MRF is the hospital's own file, not a federal dataset. MRF, OPPS, PFS, PTP, MUE are distinct references; never substitute PFS for OPPS facility payments; never substitute negotiated percentiles for dollar rates.
- Money = integer cents; quantities = decimal strings with deterministic rounding (half-up to cents). Keep original printed strings + page/line provenance.

## Rules R1–R10 (pure: `lib/engine`, consume Bill + ReferenceSnapshot)
Each finding: rule ID, stable affected line IDs, classification, evidence strength, status (fired/unchecked/passed), per-line proposed discrepancy (cents|null), i18n template + params, receipt, exclusion reason.
- R1 exact duplicate line (same provider/date/code/amount/units, no distinct modifier/encounter) → "verify duplicate"; no recovery amount; missing modifier info → unchecked.
- R2 MUE (Medicare outpatient hospital): MAI1 per line, MAI2/3 per date of service; MAI3 clinical w/ exceptions; units unknown → abstain; never binding on commercial bills.
- R3 PTP (hospital outpatient): both codes, same date/provider/setting; indicator 0 no modifier exception, 1 needs context; ignore 9/deleted/inactive.
- R4 arithmetic: units × unit price vs printed line amount; complete like-for-like subtotal vs lines incl. credits. Tolerance 1¢ per line; abstain within |qty|×½¢ (unit-price rounding), on sign mismatch, and on same-statement reversals. Never total charges vs balance; never incomplete pages. A line counts only if printed subtotal/balance don't contradict it (see Decisions 2026-12-10 review).
- R5 hospital gross charge: exact comparable item, line > 101% after unit normalization; multiple divergent rates/packaged/location mismatch → unchecked.
- R6 self-pay cash price: explicitly confirmed self-pay + comparable cash price → question only, compute difference.
- R7 published negotiated max: informational context only, no entitlement.
- R8 service date outside verified admit/discharge interval; unknown → unchecked.
- R9 Medicare OPPS separately-paid (same unit/component) ratio > 5× (demo heuristic, configurable); exclude packaged/zero/incomparable.
- R10 routine-supply phrase list (project-authored, documented) → informational question only.
Headline "Amount to ask about" = sum of positive, independent, verified R4 line arithmetic discrepancies only. Subtotal mismatch explained by same lines is not additive. Benchmarks (R5/R6/R7/R9) on separate cards, never added to arithmetic.

## Layout
app/{upload,confirm,results,letter,about-the-data} · app/api/analyze · lib/{schema,engine,data,i18n,extraction} ·
scripts/ingest/{hospital,medicare,ncci} · data/{seed,samples,raw(ignored)} · tests/ (Vitest) · e2e/ (Playwright) · docs/ (Obsidian vault) · docs/demo/

## Commands (see package.json; each documented in docs/status.md)
pnpm dev · lint · typecheck · test · eval · eval:extract · test:e2e · build · data:fetch · data:ingest · data:coverage · data:verify · demo:check · demo:reset · demo:local

## Verification before claiming done
lint, typecheck, test, eval, test:e2e, build, demo:check pass; browser check desktop + 390px mobile; EN+ES; print preview.
Never call a protected preview judge-accessible. Record actual outputs in docs/status.md.

## Cut order if late
1 local Ollama vision · 2 itemized-request/assistance page · 3 read-aloud · 4 Supabase live adapter (seed stays) · 5 second hospital. Never cut: honest coverage copy, abstention, EN/ES, receipts, tests.

## Agents
ECC (project scope) for plan/TDD/review; skills `.claude/skills/{frontend-design,webapp-testing}` (anthropics/skills@c82f95b).
Main agent owns schema, package/lock, engine integration, migrations, deploy. Data workers own scripts/ingest/<family>.
