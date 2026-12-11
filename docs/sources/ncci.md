# Medicare NCCI edits: hospital outpatient PTP and MUE

Ledger entries: `ncci-ptp-oph-v323r0` and `ncci-mue-oph-2026q4` in `docs/sources/medicare-ncci-ledger.json`. Checked 2026-12-10 (Pacific). I started at the Medicare NCCI FAQ library (https://www.cms.gov/medicare/coding-billing/national-correct-coding-initiative-ncci-edits/medicare-ncci-faq-library) and followed its sidebar to the PTP, MUE and MUE archive pages. Every file below is from the **Medicare** program, in the outpatient hospital/facility family, not Medicaid and not practitioner.

## Hospital outpatient PTP edits, v323r0 (gated: not downloaded)

- **What it is:** pairs of codes that should not be billed together on the same date of service. When a pair is billed, the Column 2 code is denied unless an NCCI-associated modifier is allowed (modifier indicator 1) and reported.
- **Effective:** 2026-10-01 to 2026-12-31. Posted September 2, 2026.
- **Page:** https://www.cms.gov/medicare/coding-billing/national-correct-coding-initiative-ncci-edits/medicare-ncci-procedure-procedure-ptp-edits
- **Links, exactly as published:** all are behind the AMA click-through. Note that the quarter is spelled `2026-q4` in f1 and `2026q4` in f2–f4.
  - `/license/ama?file=/files/zip/medicare-ncci-2026-q4-hospital-ptp-edits-ccioph-v323r0-f1.zip` (475,042 records, 0001A/0591T to 24115/G0471)
  - `/license/ama?file=/files/zip/medicare-ncci-2026q4-hospital-ptp-edits-ccioph-v323r0-f2.zip` (474,962 records, 24116/0213T to 36400/C8950)
  - `/license/ama?file=/files/zip/medicare-ncci-2026q4-hospital-ptp-edits-ccioph-v323r0-f3.zip` (475,041 records, 36405/0213T to 61564/G0471)
  - `/license/ama?file=/files/zip/medicare-ncci-2026q4-hospital-ptp-edits-ccioph-v323r0-f4.zip` (443,837 records, 61566/0213T to U0003/U0004)
- **Errata:** none listed for 2026 Q4. The page already lists v330r0 (effective 2027-01-01). It also links Q1 2027 "Hospital Outpatient PTP Quarterly Additions, Deletions, and Revisions" directly, but that is out of scope and was not fetched.
- **License:** `requires-owner-acceptance`. These files use the same CMS-hosted AMA CPT "End User Point and Click Agreement" as OPPS Addendum B: internal use within the organization in the US, for CMS programs, with no derivative or commercial use of CPT. We did not accept it and did not bypass it.
- **Sample pairs:** **none.** We have not seen the file, so we have no pairs, modifier indicators or dates for the sample codes.
- **To unblock:** the owner accepts the agreement in a browser, saves f1–f4 locally and runs `node scripts/ingest/ncci/extract-ptp-oph.mjs --zip f1.zip --zip f2.zip --zip f3.zip --zip f4.zip`. The output is `data/raw/ncci/normalized/ptp-oph-v323r0.ndjson`. The layout is unverified, so the script prints the header lines it skips for a person to check.

## Facility outpatient hospital services MUE table, effective 2026-10-01 (downloaded, local-only)

- **What it is:** the maximum units of service per code per date of service for outpatient hospital claims. The MUE Adjudication Indicator (MAI) works as follows:
  - **1:** claim-line edit; units above the limit can be billed on separate lines with modifiers.
  - **2:** date-of-service edit based on policy; this is an absolute limit.
  - **3:** date-of-service edit based on clinical judgment; it can be appealed.
- **Page:** https://www.cms.gov/medicare/coding-billing/national-correct-coding-initiative-ncci-edits/medicare-ncci-medically-unlikely-edit-mue-archive. The main MUE page now shows Q1 2027 as current. The archive labels Q4 2026 "historical reference only", but Q4 2026 is the quarter in effect today.
- **Download:** https://www.cms.gov/files/zip/medicare-ncci-2026-q4-facility-outpatient-hospital-services-mue-table.zip is a direct link with no click-through. It is 411,713 bytes, sha256 `a45ee8194cf06a2d733850f4b694d1feca08b1b55a0121b8e86574436440b4a6`, Last-Modified 2026-08-31. No R1 or errata is listed for this quarter.
- **Archive:** `MCR_MUE_OutpatientHospitalServices_Eff_10-01-2026.csv` and `.xlsx`. Only the CSV was inspected.
- **CSV structure:** record 1 is the AMA notice. Record 2 is the header (quoted, spanning several lines): `HCPCS/ CPT Code | Outpatient Hospital Services MUE Values | MUE Adjudication Indicator | MUE Rationale`. The indicator field combines number and text, e.g. `3 Date of Service Edit: Clinical`. Rows have codes only, with no descriptors. There are 15,162 data rows: 10,593 CPT, 4,500 HCPCS Level II and 69 CDT D-codes. By MAI: 42 rows are MAI 1, 6,148 are MAI 2 and 8,972 are MAI 3.
- **Embedded notice:** "Current Procedural Terminology (CPT) codes, descriptions and other data only are copyright 2025 American Medical Association. All rights reserved."
- **License:** `downloaded-direct-local-only`. CPT and CDT rows stay local. Level II rows are candidates for public export because CMS maintains Level II, but we found no explicit CMS republication statement.
- **Normalized:** `data/raw/ncci/normalized/mue-oph-2026q4.ndjson` from `node scripts/ingest/ncci/extract-mue-oph.mjs`. The output is deterministic, and the script checks the ZIP against a pinned sha256.

### Sample MUE values (MUE value / MAI)

| Code | MUE | MAI | Code | MUE | MAI | Code | MUE | MAI |
|---|---|---|---|---|---|---|---|---|
| G0378 | 72 | 3 | G0379 | 1 | 2 | G0380–G0384 | 2 each | 3 |
| J7030 | 20 | 3 | J7050 | 20 | 3 | J7040 | 12 | 3 |
| J1885 | 8 | 3 | J2405 | 64 | 3 | J1100 | 120 | 3 |
| J0696 | 16 | 3 | J2550 | 3 | 3 | J3010 | 100 | 3 |
| J2270 | 15 | 3 | J1200 | 8 | 3 | J2704 | 400 | 3 |
| J7120 | 20 | 3 | J9181 | 100 | 3 | Q9967 | 300 | 3 |
| A4216 | 25 | 3 | A4217 | 4 | 3 | J1642 | 150 | 3 |
| G0480 | 1 | 2 | G0103 | 1 | 2 | P9612 | 1 | 3 |
| 99283 | 2 | 3 | 99284 | 2 | 3 | 99285 | 2 | 3 |
| 96374 | 1 | 3 | 96375 | 6 | 3 | 96360 | 2 | 3 |
| 96361 | 24 | 3 | 96365 | 2 | 3 | 80053 | 1 | 3 |
| 85025 | 4 | 3 | 81001 | 2 | 3 | 71046 | 3 | 3 |
| 93005 | 5 | 3 | 70450 | 3 | 3 | 74177 | 2 | 3 |
| 36415 | 2 | 3 | 87635 | 2 | 3 | | | |

**Not found** in this table: J1170, J0171, C9113, J3490. These codes may have no published MUE or a confidential one; the file does not say which. Numeric rows are CPT and are local-only.
