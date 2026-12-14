# Second Opinion

Check an itemized outpatient hospital bill line by line before you pay it. Second Opinion reads the bill in your browser,
lets you fix anything read wrong, checks each line's math and the hospital's own published prices, shows the receipt for
every result, and drafts a letter and phone script for the billing office in English or Spanish.

[![Second Opinion: check your hospital bill before you pay it](docs/gallery/01-hero.png)](https://second-opinion-build4all.vercel.app)

**Try it (no sign-in):** https://second-opinion-build4all.vercel.app. Start with **Check sample bill A**.

## What it looks like

On sample bill A, line 3 lists 2 units at $102.82 but prints $308.46. The result shows the math and where each number came from.

![The finding for line 3, with its calculation](docs/gallery/04-finding.png)

If the quantity was really 3, the math adds up. Change that one number and every result, dollar figure and the letter update together.

![After changing the quantity to 3, the amount to ask about is $0.00](docs/gallery/05-edit.png)

It drafts a letter for the billing office in English or Spanish, and you can look up any drug or supply code in the hospital's published price file.

![The letter in English and Spanish](docs/gallery/06-letter.png)

![Price lookup for code J0780](docs/gallery/07-prices.png)

Built for BUILD 4 ALL, Dec 10 to 12, 2026, by Neel Bhat.

## What it checks
Ten deterministic rules (`lib/engine/rules`): line arithmetic and totals, repeated lines, dates outside the visit,
Medicare outpatient unit limits (MUE), the hospital's gross charge and discounted cash price, and a short list of
routine-supply phrases. When a rule can't be sure, it reports "couldn't check" and why. The headline "amount to ask
about" counts only arithmetic differences. It never says you were overcharged.

## Run it
```
pnpm install
pnpm dev            # http://localhost:3000
pnpm test           # 180 unit tests
pnpm eval           # 47 synthetic test bills, answers written before the engine ran
pnpm test:e2e       # 16 Playwright browser tests
```

## Data
- Washington Hospital standard-charges file (CMS HPT v3.0.0, dated Nov 23, 2026), published by the hospital under
  45 CFR part 180. The public build ships only HCPCS Level II rows; CPT codes are AMA-licensed and stay out.
- CMS ASP pricing (Oct 2026) and CMS NCCI MUE, outpatient hospital (Q4 2026).
- Every sample bill is synthetic. Washington Hospital isn't involved with this project and doesn't endorse it.

Details: `docs/Sources.md`, `docs/demo/CREDITS.md`, and the site's About the data page.

## AI use
Claude Code (Claude Opus 5.5 and Claude Fable 5.2) wrote the code, tests and data scripts from Neel's brief, under his
direction and review. No AI model runs inside the app; OCR is Tesseract.js.

Not legal or medical advice.
