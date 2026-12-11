# Medicare payment references (OPPS Addendum B, PFS)

Ledger entries: `opps-addb-2026-10` and `pfs-pfrev26d` in `docs/sources/medicare-ncci-ledger.json`. Checked 2026-12-10 (Pacific).

## OPPS Addendum B, October 2026 (gated: not downloaded)

- **What it is:** the HCPCS/CPT-level OPPS file: status indicator, APC, relative weight, payment rate and copayments. It is the correct reference for hospital outpatient (facility) lines.
- **Effective:** 2026-10-01 to 2026-12-31. The link text reads "Addendum B - Updated 10/15/2026".
- **Page:** https://www.cms.gov/medicare/payment/prospective-payment-systems/hospital-outpatient-pps/quarterly-addenda-updates/october-2026-addendum-b
- **Download link (gated):** `https://www.cms.gov/apps/ama/license.asp?file=/files/zip/October-2026-OPPS-Addendum-B.zip`. This link opens the CMS-hosted AMA "End User Point and Click Agreement", which has Accept and Don't Accept buttons. **We did not accept it and did not fetch the ZIP directly.** Status: `requires-owner-acceptance`. Addendum A and Addendum Q for October 2026 use the same gate.
- **Terms summary:** CPT use is limited to "internally within your organization within the United States for the sole use by yourself, employees and agents", within Medicare, Medicaid or other CMS programs. The terms prohibit "creating any modified or derivative work of CPT, or making any commercial use of CPT". The AMA is a third-party beneficiary, and terms beyond this agreement require a license from the AMA.
- **Columns:** not verified, because we have not seen the file. `scripts/ingest/medicare/extract-opps-addb.mjs` matches columns by header text: HCPCS Code, Short Descriptor, SI, APC, Relative Weight, Payment Rate, National Unadjusted Copayment and Minimum Unadjusted Copayment. It stops and prints the header if a required column is missing.
- **Sample values:** none. We found no status indicator, APC or payment rate for any sample code, including the Level II codes (G0378–G0384, J-codes, Q9967, C9113, A4216/A4217, P9612, and others). We cannot say from this source whether any of them is separately payable.
- **To unblock:** the project owner accepts the AMA agreement in a browser, places the ZIP under `data/raw/medicare/downloads/` and runs `node scripts/ingest/medicare/extract-opps-addb.mjs --zip <path>`. CPT rows and CPT short descriptors stay local-only.

## PFS National Payment Amount File, PFREV26D (downloaded, local-only)

- **What it is:** the fourth CY2026 **revision** file of locality-level Physician Fee Schedule amounts, which the page calls "PFS National Payment Amount File for October 2026". It was posted 2026-08-25. Revision files hold changed codes only and are not overlays. It covers **professional** payment. **Do not substitute it for OPPS facility payment.** Its "facility fee" column is the professional fee when the service is performed in a facility.
- **Page:** https://www.cms.gov/medicare/payment/fee-schedules/physician/national-payment-amount-file/pfrev26d
- **Download:** https://www.cms.gov/files/zip/pfrev26d-posted-08-25-2026.zip is a direct link with no click-through. It is 288,408 bytes with sha256 `4a6130bcceb35932cb5fb22966108c5b844fa5e87de8b1c5a9e7b3cb5cdfb85f`.
- **Archive:** `PFREV26D/PF26PD_nonQP.zip` and `PFREV26D/PF26PD_QP.zip`. Each holds `PF26PD.pdf` (the record layout; identical in both) and `PFREV26D.txt` (658 lines = 654 records + 4 `TRL-` trailer lines).
- **QP vs non-QP:** the page states that from 2026-01-01 a differential conversion factor applies for Qualifying APM Participants (QP). "The -QP file contains fees with the differential payment, whereas the -nonQP file contains the standard fees."
- **Layout (from PF26PD.pdf):** year, carrier, locality, HCPCS, modifier, **non-facility fee**, **facility fee**, filler, PCTC indicator, status code, multiple surgery indicator, 50% therapy reduction amount (non-institutional), 50% therapy reduction amount (institutional), OPPS indicator, OPPS non-facility fee, OPPS facility fee.
- **Embedded notice:** "CPT CODES AND DESCRIPTIONS ONLY ARE COPYRIGHT 2026 AMERICAN MEDICAL ASSOCIATION. ALL RIGHTS RESERVED. APPLICABLE FARS/DFARS APPLY." There is also an ADA notice for D codes.
- **Contents:** only 6 HCPCS Level II codes (A2046, A2047, A2049, Q4207, Q4223, Q4243) across 109 carrier/localities, with no CPT rows. Example: carrier 01112, locality 05, A2046 is $179.43 non-facility and facility (nonQP) and $180.33 (QP), with PCTC 3, status A and OPPS indicator 9. **None of the sample bill codes appear in this file**, because it is not the full fee schedule.
- **Normalized:** `data/raw/medicare/normalized/pfs-pfrev26d.ndjson` (1,308 rows) from `node scripts/ingest/medicare/extract-pfrev26d.mjs`. The output is deterministic, and the script checks the ZIP against a pinned sha256.
- **License status:** `downloaded-direct-local-only`. The Level II rows carry no CPT, but we have not found a CMS statement that explicitly permits republication, so we do not claim that.

## Medicare Part B ASP drug payment limits, October 2026 (downloaded, local-only)

- **What it is:** the quarterly Part B drug payment allowance limits, per HCPCS billing unit. These are the Medicare payment limits for separately payable drugs, and coinsurance is usually 20%. This file does **not** tell us whether OPPS pays a drug separately or packages it; that is the OPPS status indicator, which is still gated. The file itself also says: "The absence or presence of a HCPCS code and the payment allowance limits in this table does not indicate whether Medicare covers a drug."
- **Effective:** 2026-10-01 to 2026-12-31 (stated in the file). Limits are based on 2Q26 ASP data.
- **Page:** https://www.cms.gov/medicare/payment/part-b-drugs/asp-pricing-files
- **Download:** https://www.cms.gov/files/zip/october-2026-medicare-part-b-payment-limit-files-final.zip, labelled "Final file", 09/17/2026. It is a direct link with no click-through. It is 85,594 bytes with sha256 `a9b7afa80aae96c43cf84bf0b18648f1974429de2913e2e29d8342747174c417`.
- **Archive:** the Payment Limit File (091626) and Drugs Not Payable Under Part B (091426), each as XLS plus a "section 508 version" CSV. Only the CSVs were inspected.
- **Header (CSV record 9):** `HCPCS Code, Short Description, HCPCS Code Dosage, Payment Limit, Co-insurance Percentage, Vaccine AWP%, Vaccine Limit, Blood AWP%, Blood limit, Clotting Factor, Notes`. Payment Limit is in dollars to 3 decimals.
- **Notice:** neither the CSV nor the XLS contains a copyright or AMA notice. There are still 32 CPT vaccine and immune-globulin rows with CPT short descriptors, and these are local-only. The other 886 rows are HCPCS Level II.
- **Normalized:** `data/raw/medicare/normalized/asp-2026q4.ndjson` (918 rows) from `node scripts/ingest/medicare/extract-asp-2026q4.mjs`. The output is deterministic, and the script checks the ZIP against a pinned sha256. Each row has `payment_limit_cents`, computed exactly from the 3-decimal dollar string, so it can carry one decimal place (e.g. $0.084 is 8.4). The raw string is kept in `payment_limit_raw`, and `source_row` is the 1-based CSV record number. A9606 has limit "N/A", so its value is null.

| Code | Dosage | Limit ($) | Code | Dosage | Limit ($) |
|---|---|---|---|---|---|
| J7030 | 1000 CC | 2.263 | J7050 | 250 CC | 0.717 |
| J7040 | 500 ML | 1.385 | J7120 | 1000 CC | 2.369 |
| J1885 | 15 MG | 0.569 | J2405 | 1 MG | 0.084 |
| J1100 | 1 MG | 0.099 | J0696 | 250 MG | 0.390 |
| J2550 | 50 MG | 3.241 | J3010 | 0.1 MG | 1.362 |
| J2270 | 10 MG | 7.259 | J1200 | 50 MG | 0.855 |
| J2704 | 10 MG | 0.093 | J1642 | 10 UNITS | 0.018 |
| J1644 | 1000 UNITS | 0.201 | J0690 | 500 MG | 0.781 |
| J1580 | 80 MG | 1.849 | J0131 | 10 MG | 0.044 |
| J2795 | 1 MG | 0.040 | J3301 | 10 MG | 0.787 |
| J0780 | 10 MG | 2.475 | J7613 | 1 MG | 0.066 |
| J7620 | 2.5 MG/0.5 MG | 0.197 | J2250 | 1 MG | 0.167 |
| J0702 | 3 MG & 3 MG | 7.175 | | | |

**Not found** in the payment limit file or the Not Payable file: J1170, J0171, J9181, J1940, J2001.

## Is HCPCS Level II in the public domain? (explicit statement not found)

- We found **no explicit CMS "public domain" statement** for HCPCS Level II codes or descriptors.
- Closest statements found:
  - https://www.cms.gov/medicare/coding-billing/healthcare-common-procedure-system/quarterly-update says: "The official update of the HCPCS code system is available as a public use file below."
  - https://www.cms.gov/medicare/coding-billing/healthcare-common-procedure-system says: "CMS maintains HCPCS Level II codes, including decisions about additions, revi[sions]…" and that Level I is CPT, "maintained by the American Medical Association (AMA)".
- "Public use file" means the file is freely downloadable. It is not an explicit public-domain or licensing grant, so treat Level II export as *likely permitted, not verified*. The October 2026 Alpha-Numeric HCPCS file (`/files/zip/october-2026-alpha-numeric-hcpcs-file.zip`) was found but not fetched, and it may contain its own notice.
