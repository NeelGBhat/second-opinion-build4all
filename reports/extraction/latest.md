# Extraction eval: field match on synthetic samples

Generated 2026-12-11T03:30:34.480Z · git 6c11071 · pdfjs-dist 6.5.438 · tesseract.js 7.0.0

> Measures how exactly the live PDF-text and OCR paths transcribe these synthetic, machine-rendered statements
> (row-aligned by page/order against spec.json). It is not a general OCR accuracy figure and says nothing about rule results.

## A

Skipped: missing bill.pdf, bill.png

## B

Skipped: missing bill.pdf, bill.png

## C

Skipped: missing bill.pdf, bill.png

## _fixture-render (test fixture, excluded from aggregate)

| path | rows (aligned/expected) | dropped | extra | code | date | qty | unit_price | amount | null cells | totals | OCR ms/page | time |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| pdf_text:bill.pdf | 7/7 | 0 | 0 | 7/7 | 7/7 | 7/7 | 7/7 | 7/7 | 0 | 3/3 | – | 399 ms |
| ocr:bill.png | 7/7 | 0 | 0 | 7/7 | 7/7 | 7/7 | 7/7 | 7/7 | 0 | 3/3 | 1420 | 1517 ms |
| ocr:bill-scan.pdf | 7/7 | 0 | 0 | 7/7 | 7/7 | 6/7 | 7/7 | 7/7 | 1 | 3/3 | 935, 645 | 1677 ms |

<details><summary>Mismatches</summary>

- ocr:bill-scan.pdf p1 r4 qty: expected `4`, got `null`

</details>

## Aggregate (non-fixture samples)

No non-fixture samples with spec.json + bill.pdf + bill.png yet.
