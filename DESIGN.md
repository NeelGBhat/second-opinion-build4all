---
name: Second Opinion
description: A hospital bill after someone sat down with highlighters and a pen.
colors:
  desk: "#e4e6e3"
  sheet: "#ffffff"
  ink: "#141414"
  graphite: "#4a4a46"
  rule: "#d9d8d2"
  rule-strong: "#8c8b85"
  pen: "#2a35a8"
  pen-soft: "#e9eaf8"
  hl-yellow: "#fff25a"
  hl-green: "#8ff0a6"
  hl-pink: "#ffa3d1"
  stub: "#ffe94d"
  alert: "#a3171d"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.1rem, 1.2rem + 3.4vw, 4.25rem)"
    fontWeight: 820
    lineHeight: 0.98
    letterSpacing: "-0.025em"
    fontVariation: "'wdth' 118"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 1.3rem + 2vw, 3rem)"
    fontWeight: 820
    lineHeight: 1.02
    letterSpacing: "-0.025em"
    fontVariation: "'wdth' 118"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.6rem"
    fontWeight: 820
    lineHeight: 1.25
    letterSpacing: "-0.025em"
    fontVariation: "'wdth' 118"
  body:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
    fontFeature: "'kern'"
  label:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8rem"
    fontWeight: 700
    lineHeight: 1.3
  print:
    fontFamily: "Atkinson Hyperlegible Mono, ui-monospace, monospace"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "-0.01em"
    fontFeature: "'tnum'"
  pen:
    fontFamily: "Shantell Sans, ui-rounded, cursive"
    fontSize: "1.15rem"
    fontWeight: 520
    lineHeight: 1.25
    fontVariation: "'INFM' 70, 'BNCE' 25"
rounded:
  tag: "2px"
  control: "3px"
spacing:
  page-x: "12px"
  page-x-sm: "24px"
  sheet-x: "20px"
  sheet-x-sm: "40px"
  sheet-y: "32px"
  sheet-y-sm: "40px"
  sheet-gap: "32px"
  sheet-gap-sm: "40px"
components:
  sheet:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    padding: "40px"
  stub:
    backgroundColor: "{colors.stub}"
    textColor: "{colors.ink}"
    padding: "36px 40px"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "#000000"
    textColor: "{colors.sheet}"
  button-secondary:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "48px"
  button-secondary-hover:
    backgroundColor: "{colors.hl-yellow}"
    textColor: "{colors.ink}"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.pen}"
    padding: "0 6px"
    height: "40px"
  button-quiet-hover:
    backgroundColor: "{colors.pen-soft}"
  field:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "7px 10px"
    height: "44px"
  field-edited:
    backgroundColor: "{colors.pen-soft}"
    textColor: "{colors.pen}"
  link:
    textColor: "{colors.pen}"
  tag-benchmark:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.tag}"
    padding: "0 6px"
---

# Design System: Second Opinion

## Overview
**Creative North Star: "The Marked-Up Bill"**

Every surface is a sheet of white statement stock lying on a grey desk, printed in black and then worked over by a person with three fluorescent highlighters and a blue ballpoint. The printed layer (letterhead, itemized lines, totals boxes, mono figures) is the hospital's voice; the marks are the reader's. Colour never decorates: a swipe of yellow, green or pink is a finding the engine produced, and a pen stroke is something the patient did or the arithmetic they would write in the margin. The remittance stub at the foot of the home sheet, a full-width yellow field with a perforated edge and torn notches, holds the way in instead of a payment.

The world refuses the health-tech product page (white, teal, rounded cards, shield icons) and the previous quiet grey worksheet (neutral paper, serif headline, single blue accent, hairline rules). Nothing floats, glows or tilts. Headlines are printed heavy and expanded across the sheet like a statement title; body copy stays plain and hyperlegible because the reader may be stressed, on a phone, or reading Spanish.

Motion is two gestures only: a highlighter swipe left to right and a pen stroke drawing itself. Each mark draws once when it mounts and again when the number under it changes. Nothing else moves.

**Key Characteristics:**
- White sheets on a grey desk; black print; one soft paper shadow.
- Three highlighter hues with fixed meanings, each always beside a visible word.
- Blue ballpoint in a marker hand for circles, ticks, arrows, margin arithmetic and edited values only.
- Machine-printed figures in a mono with tabular numerals.
- Expanded heavy grotesk headlines; hyperlegible sans body.
- Square-ish 3px corners; 2px ink borders for boxes and tables.

## Colors
Black print on white stock, three fluorescent highlighters, and one blue ballpoint.

### Primary
- **Statement Ink** (#141414): All printed text, 2px box and table rules, the primary button fill, the Astryx accent (checked boxes).
- **Ballpoint Blue** (#2a35a8): The patient's pen. Circles, ticks, arrows, margin arithmetic, edited field values and borders, links, quiet buttons, focus rings, caret.

### Secondary
- **Ask Yellow** (#fff25a): "Ask about this." Arithmetic questions, supply questions, the results headline amount, the current nav step and language, selection, the progress value.
- **Checks Green** (#8ff0a6): "The math checks out." Lines whose R4 arithmetic passed; passed counts in coverage.
- **Uncompared Pink** (#ffa3d1): "Price not compared." Lines where a price rule (R5, R6, R9) abstained; unchecked counts in coverage.
- **Stub Yellow** (#ffe94d): The remittance stub field only.

### Neutral
- **Desk Grey** (#e4e6e3): Page background behind the sheets; theme colour; stub notch cut-outs.
- **Statement Stock** (#ffffff): Sheets, fields, secondary buttons.
- **Graphite** (#4a4a46): Secondary print: column heads, meta rows, captions, field labels, disabled nav steps.
- **Hairline Rule** (#d9d8d2): Row dividers between bill lines and receipt columns.
- **Strong Rule** (#8c8b85): Field borders at rest, unselected radio chips, scrollbar thumb.
- **Pen Wash** (#e9eaf8): Background of edited fields and hover on pen-coloured controls.
- **Alert Red** (#a3171d): Invalid field border and its error text only.

### Named Rules
**The Highlighter Means Something Rule.** Yellow is ask about this, green is the math checks, pink is the price was not compared. A highlight is placed only from engine output (`lib/ui/marks.ts`), never by hand for emphasis, and every swipe sits beside or on a visible word that says the same thing (a key, a column head, a margin note, or the highlighted text itself); screen readers get the word in an `sr-only` suffix.

**The Pen Belongs to the Patient Rule.** Ballpoint blue and the marker hand are reserved for the patient's marks, margin arithmetic and values the patient edited. Requests, explanations and other body text are set in the sans in ink, never in pen.

**The Multiply Rule.** Highlights blend with `mix-blend-mode: multiply` so the print beneath stays black; never set text colour on a highlight.

## Typography
**Display Font:** Archivo (variable width axis), heavy and expanded like a statement's printed title.
**Body Font:** Atkinson Hyperlegible Next, chosen for stressed readers and small screens.
**Print Mono:** Atkinson Hyperlegible Mono with tabular numerals for every machine-printed figure.
**Pen Hand:** Shantell Sans with its informality and bounce axes, a quick marker hand for the patient's marks.

All four are self-hosted at build time by `next/font`; the CSP allows `font-src 'self'` only.

### Hierarchy
- **Display** (820, clamp 2.1rem to 4.25rem, line-height 0.98, -0.025em, width 118%, measure 17 to 22ch): The one h1 on home and results.
- **Title** (820, clamp 1.9rem to 3rem, line-height 1.02): The h1 on upload, confirm, letter and about.
- **Headline** (820, 1.6rem, tight leading): Section h2s; finding titles run 1.25rem to 1.7rem in the same face.
- **Body** (400, 1.0625rem, line-height 1.55, measure 60 to 70ch): Ledes, explanations, letters. The finding's question is set at 1.1rem semibold.
- **Label** (700, 0.8rem, graphite): Bill column heads; field labels drop to 0.75rem medium graphite.
- **Print** (mono, tabular, -0.01em): Bill rows, codes, amounts, totals, step numbers, engine/run footer.
- **Pen** (520, 1.05rem to 1.15rem in margins; 2.6rem to 3rem for the circled amount to ask about): Margin notes and the patient's figures.

### Named Rules
**The Two Voices Rule.** Printed figures are mono; the patient's figures are pen. A number never appears in the sans when it is a bill value.

## Layout
Content sits in a centred column (max 84rem) with 12px gutters on phones and 24px from 640px. Each page is one or more sheets stacked with 32px gaps (40px from 640px); sheets pad 20px by 32px on phones and 40px from 640px. Breakpoints are Tailwind's defaults (640, 768, 1024, 1280). The bill table is a CSS grid: two text columns and an amount on phones, six columns from 640px, and a seventh 17rem notes margin from 1024px where the pen writes beside the row. Results keeps editable line fields on the left and the margin notes to the right from 1280px. At 1440x900 the home statement box and its primary action sit beside the headline; on phones the action moves directly under the headline. Reflow holds to 320px.

## Elevation & Depth
Flat paper on a desk: one shadow, on the sheet, and nothing else lifts.

**Shadow Vocabulary**
- **Sheet** (`0 1px 1px rgb(20 20 20 / 0.06), 0 10px 28px -12px rgb(20 20 20 / 0.28)`): Every `.sheet`. Removed in print.
- **Primary button** (`0 6px 14px -8px rgb(20 20 20 / 0.55)`): The ink button only; on hover it gains an inset 0.45rem yellow bar along its bottom edge, a highlighter stroke under the label.
- **Stub notch** (`inset 0 1px 2px rgb(20 20 20 / 0.18)`): The two desk-coloured half circles cut into the stub's edges.

## Shapes
Corners are nearly square: 3px on buttons, fields, chips and the receipt panel; 2px on small tags. Boxes (statement box, receipt panel, benchmark tags) are drawn with 2px borders, ink for printed boxes and pen for the receipt the patient opens. Bill rows are divided by 1px hairlines under a 2px ink header rule; findings start with a 2px ink top rule. Highlights carry uneven chisel-tip ends (100deg gradient fade, radii 0.2em 0.55em 0.3em 0.6em). Pen strokes are 2.4 wide with round caps and joins and non-scaling width; the circle is a loop that overshoots its start. The perforation is a 2px dashed ink line (0.7rem period).

## Components
**Statement sheet.** White stock on the desk with the sheet shadow; holds a letterhead row, the headline, the bill and totals.

**Remittance stub.** Full-width stub yellow at the foot of the home sheet, a perforation along its top and desk-coloured notches at both ends; holds a display headline, the primary and secondary actions, and the privacy line in bold.

**Buttons.** 48px tall, 20px side padding, 700 weight, 3px corners, 2px border, press moves 1px down. Primary: ink fill, white label, hover to pure black plus the yellow underline bar. Secondary: white with an ink border, hover floods highlighter yellow. Quiet: pen-blue underlined text (1.5px, 4px offset), hover pen wash. Disabled at 50% opacity. The quantity stepper uses 40px square pen-bordered buttons with pen-drawn minus and plus.

**Fields.** White, 1.5px strong-rule border, 3px corners, min 44px tall. Hover to ink border; focus swaps to a pen border plus a 3px pen ring; invalid uses a 2px alert border and alert text below; edited (`.is-edited`) turns the value and border pen blue on pen wash. Selects draw their own chevron in ink. Radio choices are chips that fill yellow with an ink border when chosen.

**Navigation.** Wordmark (display face plus a pen tick) left; steps numbered in mono, the current one highlighted yellow, unavailable ones graphite; English/Español switch with the active language highlighted. Every target is at least 40px tall.

**Marks (signature).** `Highlight` (yellow, green, pink), `Circled`, `Tick`, `Arrow` and `SummaryMark` in `components/marks.tsx`; all SVG marks are `aria-hidden`. `LineNotes` writes the margin: the quantity times unit price equation, "bill says", "ask about" with the amount circled, a tick with "math checks", and a pink "price not compared". Marks are keyed by the line's values, so an edit remounts and redraws them.

**Finding.** A 2px ink top rule, a display title, a byline row (a yellow "counts toward" tag, or a bordered "price comparison, not added" tag, then amount, rule, lines and evidence), the explanation, the question in semibold, and a pen-chevron disclosure that opens a three-column receipt boxed in pen: your bill, the published reference, and the arithmetic written in the pen hand.

**Astryx controls.** Astryx is used selectively through the `bill` theme (extends neutral: ink accent, white surfaces, 3px radius, the app's own faces). The self-pay confirmation uses its `CheckboxInput`.

## Do's and Don'ts
### Do:
- **Do** derive every highlight and pen mark from engine output through `marksFor`; give the mark a new React `key` when the value under it changes so it draws again.
- **Do** pair every highlight colour with a visible word: yellow with "ask about", green with "math checks", pink with "price not compared".
- **Do** set printed bill values in the mono with tabular numerals, and the patient's figures in the pen hand.
- **Do** keep motion to the swipe (520ms, row 560ms) and the pen draw (640ms) on `cubic-bezier(0.16, 1, 0.3, 1)`, staggered with `--delay`; under reduced motion show the finished marks.
- **Do** self-host every face through `next/font`; the CSP permits `font-src 'self'` and no external scripts or CDNs.
- **Do** ship every string in English and Spanish and check both at 390px and 1440px.
- **Do** keep print to the letter: `.no-print` on chrome and the editor, `.print-only .print-letter` for the plain 10.5pt letter, no sheet shadow, 0.75in margins.

### Don't:
- **Don't** use a highlighter colour for emphasis, decoration or branding where the engine did not produce that finding.
- **Don't** set body copy, requests or instructions in the pen hand or in ballpoint blue.
- **Don't** let colour carry meaning alone; no swatch without its word.
- **Don't** add teal, shields, rounded cards, gradients, glows or a second accent; no serif headlines or hairline-only grey worksheets.
- **Don't** add a motion beyond the swipe and the pen draw.
- **Don't** load fonts, icons or scripts from a CDN.
