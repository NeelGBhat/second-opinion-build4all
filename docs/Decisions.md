# Decisions

Dated, newest last. Superseded entries stay, marked **Superseded by …**.

## 2026-12-10 · Primary hospital source = Washington Hospital (Fremont) MRF
Reason: `/cms-hpt.txt` on washingtonhealth.com names the vendor MRF URL; asset verified as CMS v3.0.0 tall CSV,
`last_updated_on 2026-11-23`, Washington Township Hospital District, 2000 Mowry Ave Fremont CA 94538. See [[Sources]].

## 2026-12-10 · Pin GoDaddy TLS Root CA - R1 for the vendor host
apps.para-hcfs.com serves a chain ending in a 2025 GoDaddy root absent from curl/Node/macOS bundles. We pinned the root
downloaded from certs.godaddy.com (sha256 25:CF:3D:A8:…:71:9F, matched to the served chain) instead of disabling verification.

## 2026-12-10 · Public export allowlist = HCPCS Level II + revenue codes
Reason: CPT codes/descriptors are AMA-licensed; public availability ≠ redistribution permission. CPT rows stay local-only
(gated import). Public receipts show only allowlisted codes; other lines are reported as "not checked — reference not in public build".

## 2026-12-10 · Skills not reinstalled
`.claude/skills/{frontend-design,webapp-testing}` are byte-identical to anthropics/skills@c82f95bc9d46711013adb11f692bcd915f559ce0.

## 2026-12-10 · Data gate evaluated: PASSED (43 codes) using ASP, not OPPS
OPPS Addendum B and NCCI hospital PTP require accepting the AMA CPT license (click-through) → not accepted on Neel's behalf.
Medicare ASP (Oct 2026) and NCCI MUE outpatient hospital (Q4 2026) downloaded directly; Level II rows exported.
R9 requires "paid separately" → packaging status unknown without Addendum B → R9 abstains; ASP shown as labelled context on unchecked lines.
R3 runs only against synthetic test fixtures (never shown as real references).

## 2026-12-10 · Medicare amounts stored in mills
ASP limits are published to $0.001; storing integer mills avoids rounding the reference.

## 2026-12-10 · Independent false-positive review: 9 issues fixed, 7 eval regressions added
Reviewer (fresh agent, brief's verbatim prompt) reproduced 6 wrong-dollar paths; tests in `tests/review/adversarial.test.ts`
failed 9/15 before, pass after. Changes (all conservative: fewer claims, never more):
- Same-statement reversals (credit = −charge, same code/date) are matched once (`reversals()`); R4 abstains on both
  (`reversed_on_statement`); R1/R2/R3/R5–R10 evaluate only standing charges; R6 no longer treats a reversal as a discount.
- R4 line abstains when |diff| ≤ |qty| × ½¢ (`unit_price_rounding`) or signs disagree (`sign_mismatch`).
  Extraction leaves sub-cent unit prices empty with a `sub_cent_price` warning instead of rounding.
- Headline counts a line only if printed totals do not contradict it: a unique subset of line errors that explains a
  subtotal or balance gap is "already corrected"; an unexplained gap removes all line errors from the headline (`totals_disagree`).
- R6 abstains (`discounts_not_allocable`) when the balance is below charges and no adjustments are printed.
- Receipts format MRF units ("50 mg", not "50 ME"); letter cites the reference date with "price on my date of service may differ".
- Eval V01–V07 added (47 cases). Headline copy no longer claims the difference "reached your balance".

## 2026-12-10 · Sample bills print no CPT codes
The three demo bills previously printed 7 CPT code numbers that shipped in the browser bundle and receipts, outside the
manifest allowlist (HCPCS Level II only). Those cells are now blank (revenue code + description only, as many itemized
statements print); lines report "No billing code printed". CPT code numbers remain only in local tests/eval fixtures
(never bundled). If the repo is made public, review `scripts/eval/cases.ts` and `tests/` for CPT code numbers first.

## 2026-12-10 · Supabase: migrations + seed verified locally; app stays on the bundled seed (cut #4)
`supabase/migrations/20261210120000_public_references.sql` (manifest + 6 reference tables, HCPCS-L2 domain on every
code column, RLS select-only for anon/authenticated, no write grants) and generated `supabase/seed.sql`
(`pnpm db:seed-sql`). `pnpm db:verify-local` → 29/29 on postgres:17-alpine with Supabase roles emulated, incl.
denied writes, CPT rejection and identical findings/receipts from rows read as anon. Not applied to a hosted
project: the logged-in account has only unrelated projects (brief: never link them) and a new project may hit plan
limits — owner's choice. The live adapter (cut order #4) is not built; the deployed app reads only the bundled,
manifest-versioned seed, so "database unavailable or mismatched" cannot change any result.

## 2026-12-10 · OCR: digits-only re-read of empty quantity cells
`pnpm eval:extract` on the three synthetic samples showed sparse-text OCR (PSM 11) dropping lone digits in the
narrow QTY column: 13/21 quantities on PNG, 15/21 on the scan, the rest blank. Whole-column re-reads (PSM 4/6/11)
didn't help; per-row single-line reads (PSM 7, whitelist `0-9.-()`) matched every printed value in a probe. Now each
row whose QTY cell is empty after the first pass is re-read as one line (`quantityCells` → `recognizeRegion` →
`mergeWords`); re-read tokens must look like a quantity, sit inside the cell and touch no first-pass word, so nothing
already read is replaced. Result: 20/21 on both OCR paths; the one miss is sample B's credit line, read as `1` instead
of `-1` by the first pass (R4 abstains on the sign mismatch; the confirm step shows it). Cost ≈ +250 ms per page.
Never inferred from amount ÷ price; that would hide the very arithmetic errors R4 looks for.

## 2026-12-10 · Redesign: "Highlighter on the bill" (owner request)
The owner judged the quiet grey worksheet look "AI generated" and asked for a complete, original overhaul with
impeccable and Astryx installed. Owner answers: judges first, Astryx selective, keep the name and first-class Spanish.
Direction picked on impeccable's decision page (pick card; seed dc01d0ee16bb799f): every page is statement stock on a
desk; fluorescent marks carry status, always with a word (yellow = ask, green = math checks, pink = price not
compared); blue ballpoint (Shantell Sans) is the patient's own marks and edited values. Type: Archivo expanded
(headlines), Atkinson Hyperlegible Next (body), Atkinson Hyperlegible Mono (printed figures); all self-hosted by
next/font, so CSP stays `font-src 'self'`. Home runs the real engine on sample A in the tab; its marks come from the
findings, not hand-placed, and a stepper on line 3 shows the signature moment before any click-through. Astryx: theme
`bill` (src/themes/bill, extends neutral) + CheckboxInput for the self-pay confirmation; doctor 0 fail, "purity"
warning accepted by the selective choice. No e2e selector changed; one e2e added for the home live check.
Finish review (impeccable reviewer, fresh context): disposition "fix". Applied: component CSS moved into cascade
layers (an unlayered `.btn` was beating `hidden`, so both hero buttons showed); stub runs the same "Check sample bill
A" action; results shows the marked, editable bill in place of the collapsed edit panel (`#your-lines`, same
`rs-*` test ids; the e2e helper now scrolls to it instead of opening a details element); visible "price not
compared" words on pink rows; finding bylines below headings; requests set in the sans.

## 2026-12-10 · Redesign 2: clinical design language (owner request, supersedes "Highlighter")
The owner found the highlighter look bland and pasted a full design language to follow exactly ("feel free to stray
from Astryx"). Shipped on branch `redesign/clinical` (3e78f18): warm porcelain #F8F7F4, white surfaces, medical teal
#28675D, pale sage info surfaces; emerald/amber/clinical red only as status, always icon + word (ok = CircleCheck
"Adds up", ask = CircleHelp, unchecked = CircleDashed). Instrument Serif display, Geist UI, Geist tabular numerals,
all via next/font (CSP unchanged). Motion: `motion/react` with `MotionConfig reducedMotion="user"`, 150–300 ms, press
scale .97, one hero parallax, section reveals. Landing follows the spec's 8 chapters; imagery is the product's own
synthetic bill A lit as an object, not stock photos of people (no licensing, no fabrication, no external fetch).
R3/R9 shown on the landing as "Not available in this version" (AMA licence), never hidden. Receipts add horizontal
comparison bars for price benchmarks (never colour alone). Astryx runtime removed (theme `bill`, packages); the
`astryx` CLI notes in CLAUDE.md now describe an unused tool. No e2e selector changed; Spanish "monto para consultar"
unified to "monto por el que preguntar".

## 2026-12-11 · Redesign 3: anti-slop pass, new type, physical interaction (owner request)
- Owner asked for a font change, much more interaction, humanized text, and an audit against 200 signs of AI-made text and design.
- Type: Atkinson Hyperlegible Next (body), Besley (display), Atkinson Hyperlegible Mono (codes only). Reason: Geist and Instrument Serif are now default choices; Atkinson was drawn for low-vision readers, which is this audience.
- Interaction lives in `components/fx.tsx`: one document pointer listener (button sheen, magnetic primary actions, tilting cards), a dot-matrix canvas field, rolling digits, flow particles from an edit to the amount it changes, and a letter that writes itself on scroll. All decorative, aria-hidden, off under reduced motion, paused off-screen.
- Removed: per-section fade-up reveals, three-card trust grid (now one square per eval case), icon tiles, heading icons, trailing arrows, step eyebrows, middle-dot meta, the scaffold favicon.
- Copy: 67 EN and 70 ES strings rewritten; "overcharge" and "fraud" no longer appear even in negated disclaimers. Audits: docs/design/ai-tells-writing.md and ai-tells-visual.md (100 each).
- Letter: lines without a printed code no longer print "code —"; reference titles lose stray trailing punctuation.

## 2026-12-11 · Redesign 4: clinical clarity, one typeface, effects removed (owner request)
- Owner: the number font "looks very AI"; make it less gimmicky, take cues from Abbott and leading medical companies, and explain clearly what it does, the impact and who it helps.
- Type: Public Sans (U.S. Web Design System) for headlines, text, money and codes. No monospace, no display serif. Atkinson Hyperlegible Next has a slashed zero with no plain alternate (checked every ss/cv feature), which made money read like code.
- Ground cooled from porcelain #F8F7F4 to clinical white #F5F7F7; grain texture removed.
- Removed `components/fx.tsx` and everything it drove: pointer sheen, magnetic buttons, card tilt, rim light, dot-matrix canvas, flow particles, rolling digits, scroll-written letter, scroll-filled steps, hero tilt and parallax. A changed figure now gets a short teal wash in place.
- Landing adds: three sourced context figures (KFF 2022 health-care debt; 45 CFR 180 price transparency; Washington Hospital file of 523,835 rows), labelled as describing the problem, not results; "Who it helps"; and "Before you call" (itemized bill, pause collection, 501(r)(4) financial assistance policy, cash price, call notes), also on the letter page.
- Letter page adds "Download as text" (Blob on the person's device; nothing sent or stored).
- R4/R3 equations and the run line no longer join with middle dots; the letter reads "…= $205.64; the bill prints $308.46, a difference of $102.82".
- ECC healthcare-reviewer narrowed five claims (most hospitals; tax-exempt nonprofits; cash price "whether it applies"; HCPCS Level II scope; "pause collection"). ECC react-reviewer: added `'use client'`, `useId`, new-tab labels.
