---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: ["app/confirm/page.tsx","app/results/page.tsx","app/letter/page.tsx","app/upload/page.tsx","app/about-the-data/page.tsx"]
---

# Surface brief: Second Opinion (whole app; home is the lead surface)

Scope: home (Persuade), upload/confirm/results/letter (Operate), about-the-data (Read). One world across all.
Audience: hackathon judges first (owner decision), patients always.
Job: in one viewport, show a real bill being checked and the one question it produces; one obvious way to start.
Proof on hand: synthetic sample A (line 3 arithmetic, $102.82 to ask about), dated Washington Hospital file, eval 47/47.
Constraints: PRODUCT.md; EN/ES parity; strict CSP; e2e roles/labels/test ids; print prints only the letter.

## Direction contract

THESIS: Second Opinion is the bill after someone sat down with highlighters and a pen. It refuses the health-tech product page (white, teal, rounded cards, shield icon) and the previous quiet grey worksheet.

OWN-WORLD: White statement stock printed in black; fluorescent yellow highlighter marks what to ask about, green marks what checked out, pink marks what could not be checked, each with a pen mark and a word so colour is never alone. Blue ballpoint draws circles, ticks and margin arithmetic in a marker hand. Machine-printed figures in a mono; headlines in an expanded heavy grotesk; body in a hyperlegible sans. The remittance stub is a full-width yellow field with a perforated edge.

STORY: The visitor sees a bill already marked up, reads the circled $102.82 and the margin math that produced it, understands nothing is accused or uploaded, and tears off the stub: "Check sample bill A" or "Use your own bill".

FIRST VIEWPORT: One full-width statement sheet. Letterhead row: wordmark left, statement box right (Sample A, synthetic, references dated). Headline printed large across the sheet body. Itemized lines below with line 3 swiped yellow, its quantity circled, margin note in pen; a totals box with the amount to ask about circled. The yellow remittance stub at the foot of the sheet holds the primary action, visible above the fold at 1440×900.

FORM: Highlighter on the bill, IMPECCABLE'S PICK card; seed:dc01d0ee16bb799f.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

Signature interaction: the highlighter swipe and pen circle draw once on load; on results, editing a quantity re-swipes the amount and redraws the circle so the change is visible. Motion grammar: swipe (left to right, 450 ms), pen draw (stroke-dashoffset, 600 ms), nothing else moves; reduced motion shows final marks.

## Finish review 2026-12-10 (disposition: fix → applied)
- FIRST VIEWPORT amended: at 1440x900 the one in-viewport action is "Check sample bill A" under the statement box. The stub repeats the same action at the foot of the sheet and falls below the fold because the sheet shows all seven real lines of sample A; trimming lines would misstate the bill. Phones get the action directly under the headline.
- Results now carries the marked bill (engine-derived marks beside each editable line); edits redraw the swipe, tick and circle in place.
- Pen is reserved for marks and margin arithmetic; request paragraphs are set in the sans. Meta rows sit under their headings as bylines.
- Pink rows carry the visible words "price not compared".
- Component CSS lives in `@layer components` so Tailwind utilities win over it.
