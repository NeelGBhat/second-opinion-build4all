# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary audience for this release (owner-confirmed 2026-12-10): **hackathon judges** (BUILD 4 ALL, Devpost), who meet the
product through a 3-minute video and a quick click-through of the public site and decide in seconds whether it is
impressive, original and real. The people the product is for: self-pay patients and families reviewing an itemized
outpatient hospital bill, often stressed, sometimes on a phone, sometimes reading Spanish; insured patients can check
arithmetic.

## Product Purpose
A patient-side worksheet. It reads a synthetic itemized hospital bill in the browser, lets the person correct every line,
runs deterministic checks (R1–R10) against dated public references, shows exactly how each finding was obtained (a
receipt: the bill line, the reference row and file date, the formula), says plainly what it could not check, and turns
the results into an editable inquiry letter and a short call script in English or Spanish. Success: a judge understands
in 10 seconds what it does and why it is trustworthy; a patient leaves with one specific, sourced question.

## Positioning
Every number is traceable: the hospital's own published price file row, its date, and the arithmetic, side by side with
the printed bill line. It abstains instead of guessing, never claims an overcharge, and runs entirely in the browser with
nothing uploaded or saved. Signature moment: change one quantity and the finding, receipt, amount and letter update together.

## Operating Context
Judges: laptop browser, often after watching the video; may open on a phone. Patients: a paper or PDF bill beside the
screen, a phone call to a billing office, a printed letter. Demo: synthetic samples A (self-pay ED, $102.82 arithmetic
question), B (clean insured bill with a reversal), C (partial page, abstentions).

## Capabilities and Constraints
- Next.js 16 App Router, React 19, Tailwind 4, static pages; Astryx 0.7.22 used **selectively** (owner decision): controls
  and data components themed to the product's own identity; custom art direction elsewhere.
- Strict CSP: no external fonts, scripts or CDNs at runtime (fonts self-hosted via next/font). No telemetry, storage of
  user content, accounts or URL-serialized bill data.
- Honest copy rules: "amount to ask about", never "overcharge"; no fraud, entitlement, savings, HIPAA or real-world
  accuracy claims; synthetic documents only, labelled as such; "couldn't check" is a first-class state.
- The headline counts only R4 arithmetic; price comparisons are separate and never added.
- Print stylesheet prints only the letter. Existing Playwright tests rely on roles, accessible names and test ids.

## Brand Commitments
- Name: **Second Opinion** (fixed).
- Spanish is a first-class mode: full EN/ES parity, visible language switch.
- Everything else visual is open; the previous look (neutral paper, serif headline, single blue accent, hairline rules)
  was judged "AI-generated" by the owner and is an anti-reference.

## Evidence on Hand
Real: the Washington Hospital standard-charges file (Nov 23, 2026; line 17394 = J0780 cash $66.84), CMS ASP and MUE
files, `pnpm eval` 47/47 on synthetic bills (0 false alarms), extraction eval, synthetic sample bills in
`public/samples/`. Absent, never fabricate: users, testimonials, savings, endorsements, accuracy on real bills.

## Product Principles
1. Show the work: every claim on screen carries its source and arithmetic.
2. Ask, don't accuse: findings are questions a person can send.
3. Say what you couldn't check, as prominently as what you found.
4. Private by construction: the bill never leaves the page.
5. Make the signature moment unmissable: one edit visibly updates everything.

## Accessibility & Inclusion
WCAG 2.2 AA, keyboard-only flow, visible focus, 320 px reflow, reduced motion respected, screen-reader names on all
controls, plain language, EN/ES parity, print-friendly letter.
