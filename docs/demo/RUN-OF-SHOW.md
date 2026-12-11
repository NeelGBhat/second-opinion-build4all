# Run of show: 2:50 target, 3:00 hard limit

One take per beat is fine; cut between beats. Everything shown is synthetic sample A on the public site
(https://second-opinion-build4all.vercel.app) or `pnpm demo:local` (http://localhost:3000). Words: `NARRATION.md`.
Captions: `CAPTIONS.srt` (cued to these windows; realign to your final voice track). The silent Playwright
rehearsal `docs/demo/dry-run.webm` (regenerate with `pnpm demo:capture --video`) follows these beats in order.

| Time | Screen | Action (exact) | On screen when you say it | Fallback |
|---|---|---|---|---|
| 0:00–0:18 | Tab 1: `/samples/A/bill.pdf` (browser PDF viewer, fit to width) | Hold. Move the pointer slowly along line 3: QTY **2**, UNIT PRICE **102.82**, AMOUNT **308.46** | The watermark "SYNTHETIC EXAMPLE — NOT ISSUED BY HOSPITAL" is visible | Use `docs/demo/screenshots/` or `public/samples/A/preview.png` |
| 0:18–0:37 | Tab 2: `/about-the-data` | Scroll to **Public references**: Washington Hospital file, dated Nov 23, 2026, and the two CMS files | The file's date and publisher | Screenshot `13-about-the-data.png` |
| 0:37–0:45 | Tab 3: `/upload` | Click **Use sample A** | Confirm page: "Synthetic sample A" | **Choose a file** (under Your document) → `public/samples/A/bill.pdf` (live PDF reading, same rows) |
| 0:45–0:55 | Confirm | Click each **Use … for line N** unit suggestion until none remain, tick **I confirm I’m paying this bill without insurance**, click **Run the checks** | Rows with printed strings | — |
| 0:55–1:05 | Results top | Hold on headline **Ask about $102.82 on one line** and the "What was checked" table | "one oh two eighty-two" | — |
| 1:05–1:15 | Results, cash-price card for PROCHLORPERAZINE | Click **Show the calculation** | Your bill · Published reference (line 17394, Nov 23, 2026, Open the source) · ($102.82 − $66.84) × 2 = $71.96 | Screenshot `07-receipt-source-crop.png` |
| 1:15–1:22 | Results, **Lines we couldn’t fully check (4)** | Scroll to it, hold | "4 lines have no billing code" | — |
| 1:22–1:35 | Results, **Correct a number on the bill (7 lines)** (the marked bill, under What was checked) | Change line 3 quantity **2 → 3** and watch its margin marks redraw. Scroll up: headline becomes **No arithmetic errors, but 3 questions worth asking**; cash card shows **$107.94**. Then set it back to **2** | "I change one number" | Screenshot `09-after-edit-qty3.png` |
| 1:35–1:45 | Results → `/letter` | Click **Write the letter**; hold on question 1 (the $102.82 difference) | Letter question with line, math, source | Screenshot `10-letter-en.png` |
| 1:45–1:51 | Letter | Click **Español**, hold 3 s, click **English** | Spanish letter | `11-letter-es.png` |
| 1:51–2:00 | Letter | Press ⌘P (print preview), hold, Esc | Only the letter prints | `letter-example-en.pdf` |
| 2:00–2:14 | `docs/demo/architecture.svg` (open in browser) | Hold; point at Read → Confirm → Rules, then the dated snapshot | "PDF's text or Tesseract OCR" | — |
| 2:14–2:30 | Terminal at repo root | Type `pnpm eval` and press Enter (≈ 3 s); hold on the summary line | `eval: 47/47 pass · TP 29 FP 0 FN 0 · abstentions 20/20 · headline 47/47` | `docs/demo/eval-excerpt.md` |
| 2:30–2:50 | Tab 3: home page `/` | Hold on the marked-up sample sheet with the URL showing. Optional: press **+** on line 3 once (Amount to ask about → $0.00), then **−** to restore | "It helps you ask one good question." | `pnpm demo:local` page |

Stop recording 2 s after the last word. Do not show the terminal history, other tabs, bookmarks or notifications.
