# Evaluation excerpt (for the film and Devpost)

Command, from the repo root:

```
$ pnpm eval
eval: 47/47 pass · TP 29 FP 0 FN 0 · abstentions 20/20 · headline 47/47 · dataset d1c7af73f74710e9 · commit b94430c
```

What this measures: 47 synthetic test bills written by the project, each with its expected questions, expected "couldn't check" cases and expected headline declared before the engine ran. 11 were held out while the rules were built; 9 use a synthetic reference file because the real Medicare code-pair and OPPS files are not loaded. Seven (V01–V07) were added after an independent adversarial review found ways to produce a wrong dollar figure; all seven failed before the fixes.

**It does not measure real-world accuracy.** These are made-up bills testing the rules against their own definitions.

---

commit `b94430c` · engine 1.0.0 · dataset `d1c7af73f74710e9` · public snapshot `public-ccb7b28bf56d`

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


Adversarial regression cases:

- V01: Erroneous line reversed and re-billed correctly: nothing reaches the balance
- V02: Difference within unit-price rounding (100 × 0.12 printed 12.40)
- V03: Printed total already corrects one of two line errors: only the other counts
- V04: Balance already leaves the line excess out: not an amount to ask about
- V05: Self-pay balance well below charges, adjustments not printed: cash-price figure withheld
- V06: Negative quantity with unsigned amount (misread reversal): no arithmetic claim
- V07: Units charged, reversed and re-billed: unit limit counts only standing units
