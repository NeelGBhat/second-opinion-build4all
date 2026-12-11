---
name: Second Opinion
description: A calm, clinically credible second read of an outpatient hospital bill.
colors:
  porcelain: "#f8f7f4"
  surface: "#ffffff"
  stone: "#eae8e2"
  charcoal: "#17211f"
  slate: "#64716e"
  slate-deep: "#55615e"
  teal: "#28675d"
  teal-deep: "#1d4f47"
  teal-ink: "#123a34"
  sage: "#e8f1ed"
  emerald: "#237a50"
  emerald-soft: "#e5f2ea"
  amber: "#96621a"
  amber-soft: "#f7efe1"
  clinical: "#b42318"
  clinical-soft: "#fbeceb"
  line: "#dedfda"
  line-strong: "#c9cbc4"
typography:
  hero: { fontFamily: "Besley, Iowan Old Style, Georgia, serif", fontSize: "clamp(2.75rem, 1.4rem + 5.6vw, 6.5rem)", fontWeight: 400, lineHeight: 0.98, letterSpacing: "-0.02em" }
  page: { fontFamily: "Besley, Iowan Old Style, Georgia, serif", fontSize: "clamp(2rem, 1.55rem + 1.5vw, 2.75rem)", fontWeight: 400, lineHeight: 1.06, letterSpacing: "-0.012em" }
  chapter: { fontFamily: "Besley, Iowan Old Style, Georgia, serif", fontSize: "3rem", fontWeight: 400, lineHeight: 1.04, letterSpacing: "-0.015em" }
  section: { fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif", fontSize: "1.5rem", fontWeight: 600, lineHeight: 1.25, letterSpacing: "-0.015em" }
  card: { fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif", fontSize: "1.125rem", fontWeight: 600, lineHeight: 1.35 }
  metric: { fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif", fontSize: "clamp(2.5rem, 1.9rem + 2.4vw, 3.75rem)", fontWeight: 500, lineHeight: 1, letterSpacing: "-0.03em", fontFeature: "'tnum', 'lnum'" }
  lede: { fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif", fontSize: "1.0625rem", fontWeight: 400, lineHeight: 1.6 }
  body: { fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif", fontSize: "1rem", fontWeight: 400, lineHeight: 1.6 }
  label: { fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif", fontSize: "0.8rem", fontWeight: 500, lineHeight: 1.3 }
  mono: { fontFamily: "Atkinson Hyperlegible Mono, ui-monospace, SF Mono, monospace", fontSize: "0.92em", fontWeight: 400, letterSpacing: "-0.01em", fontFeature: "'tnum'" }
rounded:
  control: "10px"
  inset: "12px"
  card: "14px"
  editorial: "22px"
  pill: "999px"
spacing:
  page-x: "20px"
  page-x-sm: "32px"
  card-pad: "20px"
  card-pad-sm: "28px"
  chapter-y: "80px"
  chapter-y-sm: "112px"
components:
  button-primary: { backgroundColor: "{colors.teal}", textColor: "{colors.surface}", rounded: "{rounded.control}", padding: "11px 20px", height: "48px" }
  button-primary-hover: { backgroundColor: "{colors.teal-deep}", textColor: "{colors.surface}" }
  button-secondary: { backgroundColor: "{colors.surface}", textColor: "{colors.charcoal}", rounded: "{rounded.control}", padding: "11px 20px", height: "48px" }
  button-tertiary: { backgroundColor: "transparent", textColor: "{colors.teal}", rounded: "{rounded.control}", padding: "11px 12px", height: "48px" }
  button-tertiary-hover: { backgroundColor: "{colors.sage}", textColor: "{colors.teal}" }
  button-destructive: { backgroundColor: "{colors.surface}", textColor: "{colors.clinical}", rounded: "{rounded.control}", height: "48px" }
  button-destructive-hover: { backgroundColor: "{colors.clinical-soft}", textColor: "{colors.clinical}" }
  field: { backgroundColor: "{colors.surface}", textColor: "{colors.charcoal}", rounded: "{rounded.control}", padding: "9px 12px", height: "44px" }
  field-edited: { backgroundColor: "{colors.sage}", textColor: "{colors.teal-ink}" }
  segmented: { backgroundColor: "{colors.stone}", textColor: "{colors.slate-deep}", rounded: "{rounded.inset}", padding: "4px" }
  segmented-selected: { backgroundColor: "{colors.surface}", textColor: "{colors.charcoal}", height: "44px" }
  status-ok: { backgroundColor: "{colors.emerald-soft}", textColor: "{colors.emerald}", rounded: "{rounded.pill}", padding: "3px 10px 3px 7px" }
  status-ask: { backgroundColor: "{colors.amber-soft}", textColor: "{colors.amber}", rounded: "{rounded.pill}", padding: "3px 10px 3px 7px" }
  status-unchecked: { backgroundColor: "{colors.stone}", textColor: "{colors.slate-deep}", rounded: "{rounded.pill}", padding: "3px 10px 3px 7px" }
  status-error: { backgroundColor: "{colors.clinical-soft}", textColor: "{colors.clinical}", rounded: "{rounded.pill}", padding: "3px 10px 3px 7px" }
  status-info: { backgroundColor: "{colors.sage}", textColor: "{colors.teal}", rounded: "{rounded.pill}", padding: "3px 10px 3px 7px" }
  surface: { backgroundColor: "{colors.surface}", textColor: "{colors.charcoal}", rounded: "{rounded.card}", padding: "{spacing.card-pad}" }
  surface-editorial: { backgroundColor: "{colors.surface}", textColor: "{colors.charcoal}", rounded: "{rounded.editorial}" }
  ask-callout: { backgroundColor: "{colors.sage}", textColor: "{colors.teal-ink}", rounded: "{rounded.inset}", padding: "14px 20px" }
---

# Design System: Second Opinion

## Overview
**Creative North Star: "The Quiet Consult"**

The product reads like a good clinician's follow-up: a warm porcelain room, white sheets of paper laid on it, charcoal type, and one medical teal that marks where to act and where you are. Nothing shouts. Display lines are set in a single-weight serif for warmth and authority; everything that is read, entered or compared is set in a neutral grotesk with tabular figures, so numbers line up and can be checked.

Status is clinical and constant across every surface: emerald means the arithmetic checks out, amber means there is something to ask about, slate means it was not compared, clinical red means an input you must fix. Each one arrives as a word and an icon on a tint. The interface rejects the alarmist register of billing-dispute products: no red totals, no "overcharge", no savings claims.

**Key Characteristics:**
- Porcelain ground, white raised surfaces, hairline borders and soft ambient shadows.
- One action colour (teal); status colours never double as decoration.
- Serif for titles only; Atkinson Hyperlegible for reading; tabular numerals for every figure.
- Motion is brief, eased out, and disappears under reduced motion.
- Print shows only the letter.

## Colors
A warm-neutral clinical palette with a single teal accent and four fixed status hues, each with a soft tint.

### Primary
- **Consult Teal** (#28675d): primary buttons, links, focus ring, current step, edited values, progress fill. Deepens to **Teal Deep** (#1d4f47) on hover; **Teal Ink** (#123a34) for text on sage and the closing call-to-action panel.
- **Sage** (#e8f1ed): tertiary hover, the "what to ask" callout, step numerals, selection highlight.

### Secondary (status)
- **Emerald** (#237a50) on **Emerald Soft** (#e5f2ea): checks out.
- **Amber** (#96621a) on **Amber Soft** (#f7efe1): amount or question to ask about; the "your price" bar.
- **Clinical** (#b42318) on **Clinical Soft** (#fbeceb): invalid input and destructive actions only.

### Neutral
- **Porcelain** (#f8f7f4): page ground and inset receipt panels.
- **Surface** (#ffffff): cards, header-adjacent bars, field backgrounds.
- **Stone** (#eae8e2): segmented tracks, bar tracks, unchecked status tint.
- **Charcoal** (#17211f): all primary text (15.4:1 on porcelain).
- **Slate** (#64716e): secondary text, captions, labels (4.75:1 on porcelain, 5.09 on white).
- **Slate deep** (#55615e): secondary text on stone or sage, where plain slate falls under AA (5.26:1 on stone).
- **Line** (#dedfda) / **Line Strong** (#c9cbc4): hairlines and dividers / control borders.

### Named Rules
**The Word-Icon-Tint Rule.** A status is always rendered through `Status` or `StatusIcon` beside a visible word: a word, an icon (CircleCheck, CircleHelp, CircleDashed, CircleAlert, Info) and a tint together. Colour alone never carries meaning.

**The One Teal Rule.** Teal marks action, place and the person's own edits. It is never used for status, and amber is never used for action.

## Typography
**Display Font:** Besley (fallback Iowan Old Style, Georgia), a Clarendon with the weight of an old printed form, at 500 for h1s and landing chapter titles, tracked -0.02 to -0.028em.
**Body Font:** Atkinson Hyperlegible Next (fallback system sans), 400 to 700, for everything read, entered or compared. The Braille Institute drew it for low-vision readers; its distinct 0, O, 1, l and I matter on a bill.
**Mono Font:** Atkinson Hyperlegible Mono, for billing codes only (J0780), where 0 and O must differ.

### Hierarchy
- **Hero** (400, clamp 2.75 to 6.5rem, 0.98, -0.02em): the landing h1 only.
- **Page** (400, clamp 2 to 2.75rem, 1.06): the h1 of every app page, via `PageHeader`.
- **Chapter** (400, 2.25rem below 640px, 3rem above, 1.04): landing chapter h2s.
- **Section** (600, 1.375rem mobile, 1.5rem, -0.015em): app h2s, via `SectionTitle`.
- **Card** (600, 1.125rem, 1.35): card and step titles; finding titles run 1.125 to 1.375rem.
- **Metric** (500, clamp 2.5 to 3.75rem, -0.03em, tabular): the amount to ask about, eval score.
- **Lede** (400, 1.0625rem, slate, max 62ch) and **Body** (400, 1rem, 1.6, max 68ch).
- **Label** (500, 0.8rem, slate): field labels, column heads, figure captions.

### Named Rules
**The Tabular Figures Rule.** Every money, quantity, date and count carries `.num` (tabular, lining) so columns align and edits do not jitter.

## Layout
One page column (`WRAP`): max 76rem, 20px side padding, 32px from 640px. App pages open with `PageHeader` (48px top on sm+) then a main column beside a sticky 19rem summary rail at 1024px+; below 1024px the rail becomes a fixed bottom action bar with safe-area padding. Landing chapters alternate porcelain, white (`bg-surface` with top and bottom hairlines) and stone/55 bands, 80px vertical padding (96 to 112px on sm+). Breakpoints are Tailwind defaults (640, 768, 1024, 1280). Measures cap at 52 to 68ch.

## Elevation & Depth
Layered, not lifted: white surfaces sit on porcelain with a 1px line border plus an ambient shadow tinted with charcoal.
**Shadow Vocabulary:**
- `hairline` (0 1px 2px rgb(23 33 31 / 0.05)): `.surface`, secondary buttons.
- `raised` (adds 0 10px 28px -14px at 0.18): finding cards, summary rail, sample cards, letter paper.
- `floating` (three layers to 0 40px 80px -40px at 0.22): hero panels, sample-card hover, the landing letter preview.
The sticky header uses porcelain at 92% with a 6px blur; this is the only translucent material.

**The Ambient Shadow Rule.** Shadows are diffuse, negative-spread and charcoal-tinted; never hard offsets, never pure black.

## Shapes
Gently rounded and consistent: controls 10px, inset panels and segmented tracks 12px, cards 14px, editorial panels and the closing CTA 22px, status pills fully round. A faint SVG noise (`.grain`, 55% opacity) adds paper tooth to the hero, line anatomy and CTA only.

## Components
- **Buttons** (`.btn`): 48px tall (44px for `.btn-sm`, 56px for `.btn-lg`), 550 weight, icon 1.1rem leading the label. Primary teal with an inset highlight; secondary white with a strong line border that turns charcoal on hover; tertiary teal text with a sage hover; destructive clinical text and border. Press scales to 0.97; disabled drops to 45% opacity.
- **Fields** (`.field`): 44px, strong line border, slate on hover, teal border plus 3px teal ring at 18% on focus, clinical border and ring when invalid with an icon-led message below. A value the person changed turns sage with teal-ink semibold text (`.is-edited`).
- **Segmented choice** (`.segmented`): stone track, 44px options, selected option lifts to white with a soft shadow; focus outlines the option.
- **Status** (`.status-*`): pill, 0.82rem semibold, icon 0.95rem, five kinds.
- **Finding card** (signature): raised surface; status, then the amount top-right with "not added to the total" when it is a benchmark; title, rule · lines · evidence meta; explanation; horizontal comparison bars for benchmarks; the sage "what to ask" callout; a "show how" disclosure opening a porcelain receipt panel (your bill, reference, method).
- **Amount panel**: label, metric-size amount in amber (or emerald at zero), note; re-enters with `value-change` whenever it changes.
- **Comparison bars**: 10px stone track, rounded fills, label left and the written amount right, so the numbers stand without the bar.
- **Stepper header**: four numbered steps, current teal, done sage with a check, disabled until a bill exists; EN/ES switch on a stone track.

## Do's and Don'ts
### Do:
- **Do** pair every status colour with its word and icon through `Status` / `StatusIcon`.
- **Do** keep interactive targets at 44px or more (`min-h-11`, `.btn` 48px, steppers `size-11`).
- **Do** keep motion between 80 and 300ms for interface feedback (press 80ms, hover 180 to 260ms), eased with cubic-bezier(0.25, 1, 0.5, 1) or the small-overshoot spring cubic-bezier(0.2, 0.9, 0.3, 1.25), and gate it behind `prefers-reduced-motion`.
- **Do** make controls physical: buttons have a lit top edge, a contact shadow, a sheen that follows the pointer (`--mx/--my` from `PointerFX`), a 1px hover lift and a .97 press. `[data-magnetic]` leans a primary action toward the pointer; `[data-tilt]` leans a clickable card.
- **Do** show change travelling: `flow(from, to)` sends particles from the control you changed to the figure it changed, and `Odometer` rolls the digits. Both are decorative, aria-hidden and off under reduced motion.
- **Do** keep the one orchestrated entrance on the landing hero (bill lands, reading line passes, highlighter marks line 3, conclusions arrive) and no scroll-reveal fades on sections.
- **Don't** add fade-and-rise reveals per section, trailing arrows on buttons, eyebrow labels above titles or middle-dot meta strings. See docs/design/ai-tells-visual.md and ai-tells-writing.md.
- **Do** show comparisons as horizontal bars with the dollar figures written beside them.
- **Do** ship every string in English and Spanish through `t()`.
- **Do** mark everything except the letter `no-print`; the letter prints plain at 10.5pt.

### Don't:
- **Don't** call any figure an overcharge, a saving or money owed; it is an "amount to ask about".
- **Don't** use clinical red for amounts, findings or totals; it is reserved for errors and destructive actions.
- **Don't** set body copy, numbers or labels in the serif.
- **Don't** add hard offset shadows, glass panels beyond the sticky header, or gradients outside the hero and closing panel.
- **Don't** add raw hex or one-off radii in components; use the theme tokens.
