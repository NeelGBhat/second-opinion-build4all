# Engine evaluation — 47 synthetic bills

commit `ef2ea68` (working tree dirty) · engine 1.0.0 · dataset `d1c7af73f74710e9` · public snapshot `public-ccb7b28bf56d`

> Synthetic bills authored by the project with predeclared truth. Measures rule logic against its own specification, not real-world accuracy. Fixture cases use a synthetic reference snapshot because the real PTP/OPPS files are not loaded.

**47/47 cases pass** · headline exact 47/47 · clean controls 6 with 0 findings · holdout 11 · fixture-based 9

| Rule | TP | FP | FN | Precision | Recall | Expected abstentions hit |
|---|---|---|---|---|---|---|
| R1 | 1 | 0 | 0 | 100% | 100% | 1/1 |
| R2 | 3 | 0 | 0 | 100% | 100% | 2/2 |
| R3 | 1 | 0 | 0 | 100% | 100% | 1/1 |
| R4 | 14 | 0 | 0 | 100% | 100% | 6/6 |
| R5 | 2 | 0 | 0 | 100% | 100% | 2/2 |
| R6 | 4 | 0 | 0 | 100% | 100% | 3/3 |
| R7 | 1 | 0 | 0 | 100% | 100% | 3/3 |
| R8 | 1 | 0 | 0 | 100% | 100% | 1/1 |
| R9 | 1 | 0 | 0 | 100% | 100% | 1/1 |
| R10 | 1 | 0 | 0 | 100% | 100% | 0/0 |
| **All** | 29 | 0 | 0 | 100% | 100% | 20/20 |

| Case | Pass | Notes |
|---|---|---|
| C01 Self-pay, lines at published cash price, totals consistent | yes |  |
| C02 Insured, contractual adjustment and payment, balance consistent | yes |  |
| C03 Duplicate-looking lines in two distinct encounters | yes |  |
| C04 Charge posted twice and reversed once | yes |  |
| C05 Unknown payer, page 1 of 2 (partial) | yes |  |
| C06 (holdout) Bilateral imaging lines LT/RT (modifiers visible) | yes |  |
| A01 Quantity × price below printed amount | yes |  |
| A02 Understatement is reported, not added | yes |  |
| A03 Two independent line errors | yes |  |
| A04 (holdout) Line error not carried into printed total (total uses corrected amount) | yes |  |
| A05 Total charges differ from line sum | yes |  |
| A06 Balance does not equal charges + adjustments + payments | yes |  |
| A07 Unit price missing: arithmetic abstains | yes |  |
| A08 (holdout) Overlap: arithmetic error on a self-pay line also above gross and cash | yes |  |
| D01 Identical lines, modifiers column visible | yes |  |
| D02 Identical lines, no modifier column | yes |  |
| M01 MAI 3: units summed across two lines exceed MUE | yes |  |
| M02 MAI 2: two administrations on the same date | yes |  |
| M03 MAI 1: per-line limit exceeded on one line (fixture) | yes |  |
| M04 (holdout) MAI 1: split across lines within limit (fixture) | yes |  |
| M05 Units unknown: MUE abstains | yes |  |
| M06 (holdout) Service date before the MUE quarter | yes |  |
| P01 Active indicator-0 pair same date (fixture) | yes |  |
| P02 Indicator-1 pair with modifier 59 documented (fixture) | yes |  |
| P03 (holdout) Deleted edit does not fire (fixture) | yes |  |
| P04 (holdout) Indicator-1 pair, modifiers not shown (fixture) | yes |  |
| B01 Insured line priced 50% above the published gross charge | yes |  |
| B02 Ambiguous code (several items, different prices) abstains | yes |  |
| B03 Self-pay confirmed, two lines at gross: ask about cash price | yes |  |
| B04 Self-pay not confirmed: no cash-price question | yes |  |
| B05 (holdout) Self-pay with a discount already applied | yes |  |
| B06 (holdout) Different hospital (not matched to reference facility) | yes |  |
| B07 Insured: charge above consistent published negotiated maximum (fixture) | yes |  |
| B08 Separately paid Medicare amount, ratio above 5× (fixture) | yes |  |
| B11 (holdout) Medicare ratio below threshold (3.9×) stays quiet (fixture) | yes |  |
| B09 Drug with ASP limit but unknown packaging: R9 abstains | yes |  |
| B10 (holdout) Professional statement: facility references do not apply | yes |  |
| T01 Line dated after the visit | yes |  |
| T02 Missing line date | yes |  |
| S01 Routine supply billed separately | yes |  |
| V01 Erroneous line reversed and re-billed correctly: nothing reaches the balance | yes |  |
| V02 Difference within unit-price rounding (100 × 0.12 printed 12.40) | yes |  |
| V03 Printed total already corrects one of two line errors: only the other counts | yes |  |
| V04 Balance already leaves the line excess out: not an amount to ask about | yes |  |
| V05 Self-pay balance well below charges, adjustments not printed: cash-price figure withheld | yes |  |
| V06 Negative quantity with unsigned amount (misread reversal): no arithmetic claim | yes |  |
| V07 Units charged, reversed and re-billed: unit limit counts only standing units | yes |  |
