# Extraction eval: field match on synthetic samples

Generated 2026-12-11T05:16:06.203Z · git f088a29 · pdfjs-dist 6.5.438 · tesseract.js 7.0.0

> Measures how exactly the live PDF-text and OCR paths transcribe these synthetic, machine-rendered statements
> (row-aligned by page/order against spec.json). It is not a general OCR accuracy figure and says nothing about rule results.

## A

| path | rows (aligned/expected) | dropped | extra | code | date | qty | unit_price | amount | null cells | totals | OCR ms/page | time |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| pdf_text:bill.pdf | 7/7 | 0 | 0 | 7/7 | 7/7 | 7/7 | 7/7 | 7/7 | 0 | 4/4 | – | 433 ms |
| ocr:bill.png | 7/7 | 0 | 0 | 7/7 | 7/7 | 7/7 | 7/7 | 7/7 | 0 | 4/4 | 1315 | 1419 ms |
| ocr:bill-scan.pdf | 7/7 | 0 | 0 | 7/7 | 7/7 | 7/7 | 7/7 | 7/7 | 0 | 4/4 | 1355 | 1474 ms |

## B

| path | rows (aligned/expected) | dropped | extra | code | date | qty | unit_price | amount | null cells | totals | OCR ms/page | time |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| pdf_text:bill.pdf | 8/8 | 0 | 0 | 8/8 | 8/8 | 8/8 | 8/8 | 8/8 | 0 | 4/4 | – | 11 ms |
| ocr:bill.png | 8/8 | 0 | 0 | 8/8 | 8/8 | 7/8 | 8/8 | 8/8 | 0 | 4/4 | 1095 | 1195 ms |
| ocr:bill-scan.pdf | 8/8 | 0 | 0 | 8/8 | 8/8 | 7/8 | 8/8 | 8/8 | 0 | 4/4 | 1288 | 1403 ms |

<details><summary>Mismatches</summary>

- ocr:bill.png p1 r5 qty: expected `-1`, got `1`
- ocr:bill-scan.pdf p1 r5 qty: expected `-1`, got `1`

</details>

## C

| path | rows (aligned/expected) | dropped | extra | code | date | qty | unit_price | amount | null cells | totals | OCR ms/page | time |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| pdf_text:bill.pdf | 6/6 | 0 | 0 | 6/6 | 6/6 | 6/6 | 6/6 | 6/6 | 0 | 0/0 | – | 12 ms |
| ocr:bill.png | 6/6 | 0 | 0 | 6/6 | 6/6 | 6/6 | 6/6 | 6/6 | 0 | 0/0 | 1058 | 1202 ms |
| ocr:bill-scan.pdf | 6/6 | 0 | 0 | 6/6 | 6/6 | 6/6 | 6/6 | 6/6 | 0 | 0/0 | 1178 | 1296 ms |

## _fixture-render (test fixture, excluded from aggregate)

| path | rows (aligned/expected) | dropped | extra | code | date | qty | unit_price | amount | null cells | totals | OCR ms/page | time |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| pdf_text:bill.pdf | 7/7 | 0 | 0 | 7/7 | 7/7 | 7/7 | 7/7 | 7/7 | 0 | 3/3 | – | 12 ms |
| ocr:bill.png | 7/7 | 0 | 0 | 7/7 | 7/7 | 7/7 | 7/7 | 7/7 | 0 | 3/3 | 1776 | 1875 ms |
| ocr:bill-scan.pdf | 7/7 | 0 | 0 | 7/7 | 7/7 | 7/7 | 7/7 | 7/7 | 0 | 3/3 | 944, 749 | 1798 ms |

## Aggregate (non-fixture samples)

| path | rows | dropped | code | date | qty | unit_price | amount |
|---|---|---|---|---|---|---|---|
| pdf_text:bill.pdf | 21/21 | 0 | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) |
| ocr:bill.png | 21/21 | 0 | 21/21 (100.0%) | 21/21 (100.0%) | 20/21 (95.2%) | 21/21 (100.0%) | 21/21 (100.0%) |
| ocr:bill-scan.pdf | 21/21 | 0 | 21/21 (100.0%) | 21/21 (100.0%) | 20/21 (95.2%) | 21/21 (100.0%) | 21/21 (100.0%) |
