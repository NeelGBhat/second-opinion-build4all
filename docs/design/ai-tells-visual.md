# AI tells in visual design: audit of Second Opinion

This file covers visual design, type, imagery and motion: 100 of the 200 signs. Writing tells are in [ai-tells-writing.md](ai-tells-writing.md).

Sources: the frontend-design and impeccable skills' lists of default traits, the taste skill's no-slop house rules, and the patterns that recur in generated landing pages and app UI. Checked against branch `redesign/clinical` on 2026-12-11, using grep where a pattern can be searched and screenshots at 1440, 390 and 320 px otherwise.

Status: **clear** means checked and not present. **fixed** means it was present and was removed in this pass. **kept** means it is present on purpose, with the reason given.

## Typography

| # | Indicator | Status | Note |
|---|---|---|---|
| 1 | Inter, Geist or the system stack as the only face | fixed | Geist replaced by Atkinson Hyperlegible Next, drawn for low-vision readers |
| 2 | Instrument Serif, Playfair or Fraunces as the display serif | fixed | Instrument Serif replaced by Besley, a Clarendon |
| 3 | Monospace for small data labels | kept | Atkinson Hyperlegible Mono only for billing codes (J0780), where 0 and O must differ |
| 4 | One word of the headline in italic or a different colour | clear | |
| 5 | Tracked ALL-CAPS eyebrow labels | clear | no `uppercase` or wide tracking anywhere in app code |
| 6 | An eyebrow line above every page title | fixed | "Step N of 4" is now screen-reader text; the header shows the step |
| 7 | Title Case headings | clear | sentence case throughout |
| 8 | Gradient-filled text | clear | |
| 9 | Hero type squeezed to -0.05em tracking | clear | -0.028em at display size |
| 10 | Only the 400 and 700 weights | clear | 500, 600 and 650 do the hierarchy |
| 11 | Pale grey body text below AA | clear | rendered contrast scan, all routes |
| 12 | Lines longer than 80 characters | clear | 52 to 68ch measures |
| 13 | Proportional figures in money columns | clear | `tnum` on `.num`, `.code` and tables |
| 14 | Centred body paragraphs | clear | left aligned |
| 15 | Placeholder or lorem text | clear | every figure is engine output for a synthetic bill |
| 16 | Emoji used as icons | clear | |
| 17 | Widows in headlines | clear | `text-wrap: balance` |
| 18 | Ad-hoc font sizes with no scale | clear | hero, page, section, card and metric tokens |
| 19 | Hero headline in the "Revolutionize your X" mould | clear | "Read your hospital bill one line at a time." |
| 20 | A row of three big vanity numbers | clear | one metric (47/47) shown with its 47 cases |

## Colour and surface

| # | Indicator | Status | Note |
|---|---|---|---|
| 21 | Cream ground with a terracotta accent | kept | porcelain #F8F7F4 is the owner's pinned palette; the accent is clinical teal, no terracotta |
| 22 | Purple or indigo gradients | clear | |
| 23 | Neon accent on near-black | clear | |
| 24 | Gradient washes as decoration | fixed | radial glows behind the hero and closing panel removed; one soft light remains under the hero bill as its lighting |
| 25 | Coloured glow shadows | clear | shadows are contact shadows; the primary button's is tinted, not glowing |
| 26 | Tinted near-black (#111) for text | kept | charcoal #17211F is in the owner's palette |
| 27 | The same rgba(0,0,0,.1) shadow under everything | clear | layered, charcoal-tinted shadows by elevation |
| 28 | Colour as the only status signal | clear | every status is icon, word and tint |
| 29 | Several competing accents | clear | one teal; emerald, amber and red only for status |
| 30 | Low-contrast placeholder text | clear | |
| 31 | Rainbow chart palettes | clear | two bars, your price and the reference |
| 32 | Glassmorphism | kept | the sticky header is 92% opaque with a 6px blur so text scrolls under it legibly; no frosted cards |
| 33 | A dark-mode toggle with no purpose | clear | |
| 34 | Pastel blob backgrounds | clear | |
| 35 | Grain overlay on every surface | kept | grain only on the paper-like surfaces (hero ground, line anatomy, empty state) |

## Layout and composition

| # | Indicator | Status | Note |
|---|---|---|---|
| 36 | Centred hero: headline, subline, two buttons | clear | left-aligned copy beside a live product scene |
| 37 | Abstract 3D blob or dashboard mockup in the hero | clear | sample bill A with the engine's live result on it |
| 38 | Three feature cards, icon on top | fixed | the three trust cards became the eval grid plus two plain lists |
| 39 | Icons in pastel rounded squares | fixed | letter features and the upload icon no longer sit in tiles |
| 40 | Content chopped into identical cards | clear | tables, lists, paper and panels each have their own form |
| 41 | One border-radius for everything | clear | 10, 14 and 22px by role; 4 to 6px for paper |
| 42 | 01 / 02 / 03 markers on content that is not a sequence | clear | numbers only on the four real steps |
| 43 | "Trusted by" logo cloud | clear | |
| 44 | Testimonials | clear | never fabricated |
| 45 | Three pricing tiers with "Most popular" | clear | |
| 46 | Filler FAQ accordion | clear | |
| 47 | Stats band ("10x faster, 99% accurate") | clear | |
| 48 | Zig-zag image and text sections | clear | |
| 49 | Every section the same height and padding | clear | bands alternate porcelain, white, stone and dark teal at different heights |
| 50 | Giant empty sections | clear | |
| 51 | Broadsheet hairlines and dense newspaper columns | clear | |
| 52 | Bento grid | clear | |
| 53 | Sticky promo bar | clear | |
| 54 | Fake browser chrome around screenshots | clear | |
| 55 | Phone and laptop mockups | clear | |
| 56 | Cards nested inside cards | kept | a finding holds its calculation receipt, which is a document inside the finding |
| 57 | Dividers between everything | clear | |
| 58 | "New" and "Beta" badges | clear | |
| 59 | Decorative overlapping shapes | clear | |
| 60 | A footer mega-menu of dead links | clear | one link, About the data |

## Imagery and icons

| # | Indicator | Status | Note |
|---|---|---|---|
| 61 | Stock photos of smiling doctors or patients | clear | the product's own synthetic bills are the imagery |
| 62 | Isometric 3D illustrations of people | clear | |
| 63 | Gradient-mesh hero art | clear | |
| 64 | An icon beside every heading | fixed | heading icons removed; icons stay on status, actions and the two trust lines |
| 65 | Sparkles or a magic wand for "AI" | clear | |
| 66 | Robot or brain icons | clear | |
| 67 | Mixed icon sets and stroke weights | clear | one set, lucide |
| 68 | A fake product UI with made-up data | clear | every number on the landing page is computed live |
| 69 | Invented charts | clear | |
| 70 | Hotlinked or third-party images | clear | all assets self-hosted; strict CSP |
| 71 | A letter in a gradient square as the logo | clear | two overlapping lenses, a first look and a second |
| 72 | The framework's default favicon | fixed | replaced by the lens mark (`app/icon.svg`) |

## Motion

| # | Indicator | Status | Note |
|---|---|---|---|
| 73 | Fade and slide up on every section as it scrolls in | fixed | `Reveal` removed from all eight chapters |
| 74 | Hover lift on every card | clear | only the clickable sample cards lean toward the pointer |
| 75 | Infinite bobbing or floating | kept | the dot field's reading band passes slowly; it pauses off-screen and is still under reduced motion |
| 76 | Typewriter headline | clear | headlines never type; the sample letter writes itself only as you scroll to it, with the full text always in the DOM |
| 77 | Parallax for its own sake | kept | the hero layers sit at three depths and drift a few pixels; nothing else uses parallax |
| 78 | Animated gradient borders | clear | a rim light follows the pointer on hover only |
| 79 | Confetti | clear | |
| 80 | Exaggerated bounce on everything | clear | springs settle in one small overshoot |
| 81 | Slow UI feedback (over 500ms) | clear | presses 80ms, hovers 180 to 260ms; the hero's 2.4s entrance plays once |
| 82 | Animation that ignores reduced motion | clear | global CSS rule, `MotionConfig reducedMotion="user"`, canvases drawn once and left still |
| 83 | Layout shift from animation | clear | rolling digits use tabular figures; unwritten letter text keeps its space |
| 84 | Custom cursors or cursor trails | clear | |
| 85 | Scroll-jacking | clear | native scrolling only |
| 86 | Spinners for instant operations | clear | |
| 87 | Marquee tickers | clear | |
| 88 | Vanity numbers counting up on load | clear | digits roll only when an edit changes the value |
| 89 | Particle backgrounds unrelated to the content | kept | the dot field is the dot-matrix paper bills were printed on; flow particles show a change travelling to the amount it changes |
| 90 | Hover effects on things you cannot use | kept | on the line anatomy, pointing at a label lights the matching part of the printed line, which is the explanation |

## Interaction and UI copy patterns

| # | Indicator | Status | Note |
|---|---|---|---|
| 91 | → appended to buttons and links | fixed | trailing arrows removed; back links keep a left arrow |
| 92 | "Get started" and "Learn more" | clear | buttons name the action ("Check sample bill A", "Run the checks") |
| 93 | Two CTAs with equal weight | clear | primary and secondary are visibly different |
| 94 | Controls that do nothing | clear | |
| 95 | `href="#"` placeholders | clear | grep finds none |
| 96 | Missing focus states | clear | 2px teal `:focus-visible` everywhere |
| 97 | Tap targets under 44px | clear | buttons 44 to 56px |
| 98 | Newsletter pop-ups and modals | clear | |
| 99 | Cookie banners | clear | no cookies, no telemetry |
| 100 | Meta strings joined with middle dots | fixed | finding meta became three tags; citation and receipt lines use commas |
