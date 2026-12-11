# Narration (draft for Neel to record)

First person, no personal history. Every number below is from synthetic sample A, the hospital file dated
Nov 23, 2026, or `pnpm eval` at the release commit. Target 2:45–2:50, hard limit 3:00.

Spoken words: **326** (counted as spoken: a hyphenated word or a number is one word). At ~120 words a
minute that is about 163 s of speech; with ~10 s of pauses and transitions the cut lands near 2:45–2:50.
Edit freely into your own words, but keep the numbers and the sentences marked ★: they carry the honesty
limits (this is an example; it is a question, not an overcharge claim; the tests are not real-world accuracy).

Measured dry read: macOS `say -r 140` reads the script in 2:07 (per beat 13.0 / 17.3 / 42.9 / 15.2 / 24.2 / 13.9 s);
the remaining time in each beat is on-screen action. Time your own read once and move caption cues to match.

---

**[0:00–0:18] The bill** (33 words)

★ This is a made-up hospital bill, an example. Line three: two anti-nausea shots at one oh two eighty-two
each. That's two oh five sixty-four. So why does it say three oh eight forty-six?

**[0:18–0:37] The hospital's own file** (42 words)

Hospitals have to publish their prices. Washington Hospital in Fremont posted this file, dated November
twenty-third. One line lists this exact drug at a cash price of sixty-six eighty-four. But the file is a
hundred eighty megabytes. Nobody checks that by hand.

**[0:37–1:35] Confirm, check, receipt, edit** (115 words)

So I built Second Opinion. I load the sample. A real file is read right here in the browser, never uploaded,
and nothing runs until I confirm the lines. The headline counts only arithmetic: one line, one oh two eighty-two to ask about.
Price comparisons get their own cards and are never added in. Show the calculation: my line, the hospital's
line with its date and a link, and the exact math. ★ It also says what it couldn't check: four lines have
no billing code, so it doesn't guess. Now, what if the paper actually said three? I change one number. The
arithmetic question disappears, and the cash-price question grows to one oh seven ninety-four.

**[1:35–2:00] The letter** (43 words)

Then it writes the letter. Each question names the line, the math and the source, in plain words. I can
edit anything. One click turns it into Spanish. Print preview shows just the letter, ready to mail. There's
a short phone script too.

**[2:00–2:30] How it works, and how it was tested** (58 words)

Under the hood: the PDF's text or Tesseract OCR, in the browser, then plain TypeScript rules in whole cents,
against a dated snapshot of the hospital file and two Medicare tables. The bill never leaves the page.
★ On 47 synthetic test bills, 47 of 47 pass with zero false alarms. They're made up, so that's not
real-world accuracy.

**[2:30–2:50] Who it's for, one limit, what's next** (35 words)

★ It's for people paying out of pocket for an outpatient visit. One limit: it knows one hospital's prices.
Next: more hospitals. ★ It doesn't tell you you were overcharged. It helps you ask one good question.

---

Closing title card (silent, 2–3 s): **Second Opinion** · second-opinion-build4all.vercel.app

## Pronunciation and pacing notes
- "J0780" is not read aloud. If you want to name the drug: prochlorperazine (pro-klor-PAIR-a-zeen).
- "one oh two eighty-two" = $102.82; "two oh five sixty-four" = $205.64; "three oh eight forty-six" = $308.46;
  "sixty-six eighty-four" = $66.84; "one oh seven ninety-four" = $107.94. All appear on screen as you say them.
- Pause one beat after "three oh eight forty-six?", after "by hand." and after "I change one number."
- Running long? Cut "There's a short phone script too." first, then "I can edit anything."
- Facts behind the lines: the file is 180,700,661 bytes (`data/raw/washington/standardcharges.csv`, retrieved
  Dec 11 02:57 UTC); line 17394 is the J0780 row (gross $102.82, discounted cash $66.84); the receipt shows it.
