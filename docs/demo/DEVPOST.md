# Devpost draft: Second Opinion

> Draft for Neel. Every number here was produced by a command in this repo at the release commit (see
> `HANDOFF.md`). Replace the bracketed owner text; don't add claims the build can't show.

**Tagline:** Check a hospital bill line by line, see exactly how each question was found, and send a letter you wrote.

**Try it:** https://second-opinion-build4all.vercel.app (no sign-in; use **Check sample bill A**)
**Code:** [owner: add the repository link if you make it public; see HANDOFF.md before you do]
**Video:** [owner: YouTube/Vimeo link]

## Inspiration
[Owner: in your own words, why this problem. Don't use a real person's bill or story unless it's yours to tell.]

## What it does
Second Opinion is a worksheet for people paying out of pocket for an outpatient hospital visit, and for families helping
them. You give it an itemized bill (PDF, scan, photo, or typed in). It reads the lines **in your browser**, nothing is
uploaded or saved, and shows you every line to confirm before anything is compared. Then it runs ten deterministic
checks against dated public references:

- arithmetic (quantity × unit price vs. the printed amount; subtotals and balance)
- repeated lines, and service dates outside the visit
- Medicare's outpatient-hospital unit limits (MUE)
- the hospital's own published gross charge and discounted cash price (Washington Hospital, Fremont CA, file dated Nov 23, 2026)
- Medicare drug payment limits (ASP) as labeled context only
- a short, documented list of routine-supply phrases, as a question only

The headline, **"Amount to ask about"**, counts only arithmetic differences that the bill's own totals don't show as
corrected. Price comparisons are listed separately and are never added in. Every result opens to a receipt: your line
as printed, the reference row with its file, date and position in the file, and the exact formula. When it can't check
something (no code, an ambiguous price, a different unit, a license-restricted file) it says so and why. It never guesses.

Change one number (say the quantity was read wrong) and every finding, receipt, amount and the letter update together.
The letter is an editable inquiry in English or Spanish, with a short phone script, print layout and read-aloud using
the device's own voices. It can also be copied or downloaded as a text file. Beside it is a short checklist for the
call: ask for an itemized bill if you only have a summary, ask whether collection can pause while they review, ask
about the hospital's financial assistance policy (tax-exempt hospitals must have a written one, IRC 501(r)(4)), ask
whether a discounted cash price applies, and write down who you spoke with.

Two smaller tools work without a full bill. **Look up a price** searches the 4,029 published rows by billing code or
by words from the bill and shows the gross charge, the discounted cash price and the row numbers in the hospital's file.
**Ask for an itemized bill** writes an editable English or Spanish letter for people who only received a summary
statement, which is the usual first obstacle. The confirm screen also explains each column in plain language.

Why it matters: in KFF's 2022 survey, 41% of U.S. adults had debt from medical or dental bills. Since 2021, federal
rules have required most hospitals to publish their prices, but in files like Washington Hospital's, which has more than
500,000 rows. Second Opinion does that lookup and shows its work. (These figures describe the problem; they are not
results from the app.)

It does **not** say you were overcharged, that you're owed anything, or that a bill is fraudulent. It helps you ask a
specific, sourced question.

## How we built it
- **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind 4**. Every page is static; the bill never reaches a server.
  One optional API route re-runs the same engine for the three synthetic samples only (strict schema, 16 KB cap).
- **Reading bills:** PDF.js text layer for digital PDFs; **Tesseract.js** OCR (WASM, English LSTM model) for scans and
  photos, both served from the site under a strict Content-Security-Policy. Rows, columns and totals are rebuilt from
  word positions, with every printed string and its page/row kept for the receipt.
- **Rules engine:** pure functions over a typed `Bill` and a versioned `ReferenceSnapshot`; money in integer cents,
  quantities as decimal strings, half-up rounding, explicit tolerance and abstention rules. Each finding carries rule ID,
  line IDs, evidence strength, status (flagged / passed / couldn't check), an i18n template and a receipt.
- **Data pipeline:** streams the hospital's 180 MB, 523,835-row standard-charges CSV into 9,569 outpatient items with
  HCPCS codes, keeps the 4,029 HCPCS Level II items that can be published (CPT is AMA-licensed), and joins them with the
  CMS ASP file (266 rows) and the outpatient-hospital MUE table (419 rows). One manifest records each file's URL,
  retrieval time, SHA-256 and effective dates; the browser bundle only ships that allowlisted snapshot.
- **Supabase (optional mirror):** SQL migrations with select-only row-level security and a domain that rejects CPT-shaped
  codes, plus a generated seed. Verified on local Postgres 17 (`pnpm db:verify-local`: 29/29, including denied writes
  and identical results from rows read as the anonymous role). The live site doesn't need it.
- **Accessibility and language:** full English/Spanish UI, letter and call script; keyboard-only flow; visible focus;
  tested at 390 px mobile width; print stylesheet that prints only the letter.

## Challenges we ran into
- **Licensing.** CPT codes and the Medicare code-pair and OPPS files require accepting the AMA license. We didn't accept
  third-party terms, so the sample bills print no CPT codes and those checks report "couldn't check" instead of guessing.
- **Ambiguous prices.** 160 of 451 Level II codes have several chargemaster items with different prices. The tool won't
  pick one.
- **Units.** Drug lines are billed per "10 MG" or "4 MG"; prices compare only when the units match or convert exactly.
- **False alarms from credits.** An adversarial review found seven ways to produce a wrong dollar figure: reversed
  charges, sub-cent unit prices, sign mismatches, totals that disagree. All seven became test cases (V01–V07) and were
  fixed. The arithmetic headline now abstains unless the bill's own totals support it.

## Accomplishments we're proud of
- `pnpm eval`: **47/47 synthetic test bills pass**: 29 expected questions found, **0 false alarms**, 0 missed, all
  20 expected "couldn't check" cases reported, headline exact on 47/47. The answers were written before the engine ran.
  These are made-up bills testing the rules against their own definitions, **not real-world accuracy**.
- Extraction on the three synthetic samples (`pnpm eval:extract`): the PDF text path reproduced all 21 rows and every
  field exactly. OCR (PNG and scanned PDF) found all 21 rows with every code, date, unit price and amount right, and
  20/21 quantities; it read one credit's −1 as 1. Getting there took a second, digits-only OCR pass over empty quantity
  cells (it had been 13/21). That's why the confirm step comes before any check.
- 180 unit tests (engine rules, letter, price search, i18n parity, extraction) and 16 Playwright browser tests on desktop and mobile, including the full Spanish flow, 320 px reflow and the one-edit signature moment.

## What we learned
[Owner]

## What's next
More hospitals' published files; the Medicare outpatient fee schedule and code-pair checks if a license allows it; a
stronger OCR pass for narrow number columns; usability sessions with people who actually pay out of pocket.

## Built with
nextjs, react, typescript, tailwindcss, zod, pdf.js, tesseract.js, playwright, vitest, postgresql, supabase (migrations),
vercel. Full versions and licenses: `docs/demo/CREDITS.md`.

## AI use
Built with **Claude Code (Claude Opus 5.5)**, which wrote the code, tests, data scripts, synthetic samples and docs from
Neel's brief and ran the checks. A separate Claude review agent did the adversarial review. **Fable and ChatGPT** were
used for planning. No AI model runs in the app; OCR is Tesseract.

## Data and assets
Washington Hospital standard-charges file (hospital-published, Nov 23, 2026); CMS ASP payment limits (Oct 2026);
CMS NCCI MUE, outpatient hospital (Q4 2026). All bills are synthetic and marked "SYNTHETIC EXAMPLE — NOT ISSUED BY
HOSPITAL". Washington Hospital is named only to match its published prices; it has no involvement in or endorsement of
this project.

## Built during the event
All code, data scripts, samples and docs in the repository were written Dec 10–12, 2026 (first commit Dec 10, 19:07 PST).
