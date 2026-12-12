# Filming card (one page)

**Before you start (5 min)**
- Browser: Chrome **Guest window** (no bookmarks, extensions or history). Hide the bookmarks bar (⌘⇧B).
  Turn on macOS **Do Not Disturb**. Close Slack, Mail and Messages.
- Screen: record a 1920×1080 area. Chrome zoom **125%** on a 1920-wide display, **100%** on a MacBook's default
  scaled display (1440–1512 wide). The top bar (Second Opinion … English/Español) must fit on one line.
- Mic: a wired or USB mic 15–20 cm away, quiet room, no fan. Record a 5-second room-tone clip first.
  Recording voice separately (QuickTime → New Audio Recording) and laying it over the screen take is fine.
- Open 3 tabs, in this order:
  1. https://second-opinion-build4all.vercel.app/samples/A/bill.pdf
  2. https://second-opinion-build4all.vercel.app/about-the-data
  3. https://second-opinion-build4all.vercel.app/upload
  Also open `docs/demo/architecture.svg` in a 4th tab and a terminal at the repo root (font size 18+, `clear`).
- Reset between takes: reload tab 3 (nothing is saved; a reload is a full reset). Locally: `pnpm demo:reset`.

**Clicks** (timings and words: `RUN-OF-SHOW.md`, `NARRATION.md`)
1. Tab 1: point along line 3: QTY 2 · 102.82 · 308.46. *(0:00)*
2. Tab 2: scroll to **Public references**; hold on the Nov 23, 2026 hospital file. *(0:18)*
3. Tab 3: **Use sample A** → click every **Use … for line N** → tick **I confirm I'm paying this bill without insurance** → **Run the checks**. *(0:37)*
4. Hold on **Ask about $102.82 on one line**. On the PROCHLORPERAZINE cash-price card: **Show the calculation**. *(0:55)*
5. Scroll to **Lines we couldn't fully check (4)**. *(1:15)*
6. Scroll to **Correct a number on the bill**, set line 3 quantity to **3**, scroll up, then set it back to **2**. *(1:22)*
7. **Write the letter** → **Español** → **English** → ⌘P, hold, Esc. *(1:35)*
8. Architecture tab, then terminal: `pnpm eval`. *(2:00)*
8b. *Optional, only if you are under 2:35:* `/prices` → click the **J0780** example; hold 3 s on $102.82 and $66.84. Say nothing new, or "You can also look up any published price." *(adds about 6 s)*
9. Tab 3 → home page with the URL visible (optional: **+** then **−** on line 3). **Stop 2 s after the last word.** *(2:30–2:50)*

**If something fails**
| Live dependency | Symptom | Do this |
|---|---|---|
| Public site | Page won't load | `pnpm demo:local` → http://localhost:3000 (same build, same sample). Say the URL in the last beat instead of showing it. |
| Sample button | Nothing happens | **Choose a file** (under Your document) → `public/samples/A/bill.pdf` (read live in the browser; same rows). |
| Fonts/network | Looks unstyled | Reload once; fonts are served by the site, not Google. If still broken, switch to `pnpm demo:local`. |
| Terminal eval | Slow or errors | Show `docs/demo/eval-excerpt.md` instead; the numbers are the same. |
| Print preview | Dialog differs | Show `docs/demo/letter-example-en.pdf`. |
| Read-aloud | Not in the film | Uses this device's voices only; skip it. |
Never film a real bill, an account number or a real name. Only the synthetic samples.

**Save as**: `~/Movies/second-opinion/so-screen-take1.mov`, `so-voice-take1.m4a`, final export
`second-opinion-build4all.mp4` (1920×1080, H.264, ≤ 3:00) and `second-opinion-build4all.srt` (from `CAPTIONS.srt`,
realigned). Keep these out of the repo.
