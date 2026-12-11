# AI writing tells: audit of Second Opinion copy

Scope: every user-facing string in `lib/i18n/ui.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts`, `lib/letter/index.ts` and the page metadata in `app/layout.tsx`, in English and Spanish. Checked 2026-12-11 on branch `redesign/clinical` with grep plus a full read of the rendered letter and call script for samples A and C.

Status values: **clear** (checked, none found), **fixed** (found and rewritten; one example key), **kept on purpose** (with the reason).

| # | Tell | Status | Example key or reason |
|---|------|--------|-----------------------|
| 1 | "Not X but Y" contrast | fixed | `land.letter_title` ("Leave with a letter, not a list of codes") |
| 2 | Punchy one-line closer | fixed | `results.declined_note` ("We’d rather say nothing than guess") |
| 3 | Dramatic fragments | fixed | `land.demo_title` ("Change one number. Everything follows.") |
| 4 | Throat-clearing opener ("Here’s the thing") | clear | grep: 0 |
| 5 | Arguing with an unstated claim | fixed | `land.problem_title` ("written for billing systems, not for the people paying them") |
| 6 | Forced triad | fixed | `land.hero_lede` (reads, checks, helps); three-item lists of real things kept |
| 7 | Repeated sentence openings | fixed | `r4.subtotal.question` (three letter questions all began "Please explain") |
| 8 | Metronomic sentence lengths | fixed | `land.problem_body` |
| 9 | Rhetorical questions as headings | clear | only real form questions (`ctx.payer`) |
| 10 | "From X to Y" framing | fixed | `land.how_title` |
| 11 | Pull-quote slogan heading | fixed | `land.trust_title` ("Built to show its work.") |
| 12 | False agency (object doing a human act) | fixed | `land.eval_title` ("Tested before it speaks") |
| 13 | Narrator from a distance | clear | copy addresses "you" |
| 14 | Meta-commentary about the page | kept on purpose | `about.lede` "This page lists those files" orients a reader who arrived from a link |
| 15 | Heading repeated in first sentence | clear | |
| 16 | Re-explaining what the reader knows | clear | |
| 17 | Same closer on every block | fixed | `r8.note.posting_dates` ("This is a question.") |
| 18 | Recap sentences ("In summary") | clear | grep: 0 |
| 19 | Semicolon-stacked label clauses | fixed | `r5.note.basis` |
| 20 | Telegraphic fragments posing as sentences | fixed | `r7.note.basis` ("Context only; no amount.") |
| 21 | Passive voice hiding the actor | fixed | `letter.request` ("While they are being reviewed") |
| 22 | Missing subject | fixed | `r10.method` ("Whole-word match against...") |
| 23 | Shallow -ing riders | clear | |
| 24 | Stacked hedges ("may potentially") | clear | |
| 25 | Vague declarative | clear | |
| 26 | Lazy extremes (every, always, never) | fixed | `land.trust_source` ("Every result"); literal guarantees such as "never added" kept because the engine enforces them |
| 27 | Inflated significance | clear | |
| 28 | Borrowed authority ("experts say") | clear | |
| 29 | Avoiding "is" ("serves as", "stands as") | clear | grep: 0 |
| 30 | Vague association ("in terms of") | clear | |
| 31 | Stock AI vocabulary (delve, robust, crucial, landscape, tapestry) | clear | grep: 0 |
| 32 | Sales words (seamless, powerful, effortless) | clear | grep: 0 |
| 33 | Speed hype ("instantly", "in seconds") | fixed | `upload.samples_note` ("so it loads instantly") |
| 34 | Filler adverbs (simply, just, actually, really) | clear | grep: 0 |
| 35 | Intensifiers (truly, genuinely, deeply) | clear | grep: 0 |
| 36 | "Unlock", "empower", "elevate" | clear | grep: 0 |
| 37 | "Peace of mind", "worry-free" | clear | grep: 0 |
| 38 | Business jargon (navigate, leverage) | clear | grep: 0 |
| 39 | Additionally, Moreover, Furthermore | clear | grep: 0 |
| 40 | Ultimately, In conclusion | clear | grep: 0 |
| 41 | "It’s worth noting" | clear | grep: 0 |
| 42 | "Not only... but also" | clear | grep: 0 |
| 43 | "Whether you’re X or Y" opener | clear | |
| 44 | "Imagine..." opener | clear | grep: 0 |
| 45 | "Say goodbye to" | clear | grep: 0 |
| 46 | "By design" slogan | fixed | `upload.private` ("Private by design") |
| 47 | Abstract nouns for verbs | clear | |
| 48 | "You may want to consider" softeners | clear | |
| 49 | Unglossed jargon | kept on purpose | MUE, MAI, PTP stay in receipts because they are the source’s own names; rule labels gloss them |
| 50 | One concept, several names | fixed | ES `r4.note.not_added` ("monto para consultar" now "monto por el que preguntar") |
| 51 | Gendered default in Spanish | fixed | ES `ctx.not_sure` ("No estoy seguro" now "No sé"); also `land.final_title`, `ctx.inpatient` |
| 52 | Mixed "we" and "the tool" | kept on purpose | "we" narrates the arithmetic in receipts (`r4.line.method`); UI copy says "it" or "the tool" |
| 53 | "Please note" | clear | |
| 54 | "Kindly" and over-politeness | clear | |
| 55 | "Simple" or "easy" promises | clear | |
| 56 | Em dash as connector | fixed | `app/layout.tsx` metadata title; 0 left in copy |
| 57 | En dash as connector | clear | only date ranges remain (`r8.equation`) |
| 58 | Arrows on links or buttons | clear | grep: 0 |
| 59 | Exclamation marks | clear | grep: 0 |
| 60 | Ellipsis for suspense | kept on purpose | only on progress states (`home.checking`), meaning work in progress |
| 61 | Middle-dot meta joiners | kept on purpose | compact data rows only (`r4.line.equation`, `results.run_meta`); tests select on the equation text |
| 62 | Colon reveal ("The result: ...") | clear | |
| 63 | Semicolon chains | fixed | `r5.note.basis` |
| 64 | Stacked parentheticals | clear | |
| 65 | "(s)" plural hedge | fixed | `r4.note.subtotal_explained_by_lines` ("line error(s)") |
| 66 | Curly and straight quotes mixed | kept on purpose | UI uses typographic ’ throughout (e2e selects "I’m"); engine templates quote bill text with straight quotes so pasted letters stay plain |
| 67 | Scare quotes | clear | quotes only wrap bill text or option names |
| 68 | Periods on button labels | clear | |
| 69 | Title Case headings | clear | grep for three capitalized words: 0 |
| 70 | ALL-CAPS labels | clear | only acronyms (HCPCS, JPEG) and bill descriptions as printed |
| 71 | Chatbot residue ("Great question") | clear | grep: 0 |
| 72 | Apologies in errors | clear | grep "sorry", "oops", "apolog": 0 |
| 73 | Errors with no way forward | fixed | `extract.error.corrupt` now says to save or download the file again |
| 74 | Accuracy overclaims | clear | `about.eval_caveat` keeps "Passing them doesn’t show that the tool is accurate on real bills" |
| 75 | Cute brand voice ("We’ve got you") | clear | grep: 0 |
| 76 | "Don’t worry" reassurance | clear | |
| 77 | "Let’s" | clear | grep: 0 |
| 78 | "Ready to...?" CTA | clear | grep: 0 |
| 79 | Possessive pep | fixed | `letter.lede` ("Edit anything; it’s your letter.") |
| 80 | Accusation words, even negated (overcharge, fraud) | fixed | `footer.disclaimer`, `home.limit_1`, `about.limit_1`, `r6.note.basis` |
| 81 | "As an AI" disclaimers | clear | |
| 82 | Hedging everything | clear | unknowns are stated as unknown, once |
| 83 | Emotional mirroring | kept on purpose | `land.problem_body` names the real cost (time and calm after a visit) once |
| 84 | Vague benefit ("Get clarity") | clear | |
| 85 | Invented testimonials or social proof | clear | |
| 86 | Bold as decoration | clear | no markup in strings |
| 87 | A heading for every block | clear | no heading strings added; layout is owned by the design work |
| 88 | Emoji | clear | grep: 0 |
| 89 | Parallel three-word step labels | fixed | `land.step_3` ("See every check"), `land.step_4` ("Ask clearly") |
| 90 | Vague buttons (Submit, Continue) | clear | buttons name the action (`confirm.run` "Run the checks") |
| 91 | "Click here", "Learn more", "Get started" | clear | grep: 0 |
| 92 | Placeholder text left in | kept on purpose | `[Your name]` and other brackets are fill-in fields in the letter |
| 93 | "Copied!" style toasts | clear | `letter.copied_letter` "Letter copied." |
| 94 | Cute loading copy | clear | `results.loading` says what loads |
| 95 | Empty states that cheer or blame | clear | `empty.title` "Nothing to check yet" |
| 96 | Tooltip repeats its label | clear | |
| 97 | Inconsistent product terms | clear | "Confirm step", "amount to ask about" used the same way everywhere |
| 98 | Tagline after a dash in the page title | fixed | `app/layout.tsx` title |
| 99 | Sweeping hero promise | fixed | `land.hero_title` ("Understand every line of your hospital bill") |
| 100 | Same phrase repeated across notes | kept on purpose | "Not added to the amount to ask about" repeats the exact concept name the hard rules require |

Known leftovers outside copy scope: the letter prints a dash glyph after "code" for a line with no printed code (`lib/letter/index.ts` null fallback), and reference titles from `data/seed` carry their own dashes and punctuation (for example "No R1/errata listed for this quarter., dated").
