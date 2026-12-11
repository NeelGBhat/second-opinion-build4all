# Decisions

Dated, newest last. Superseded entries stay, marked **Superseded by …**.

## 2026-12-10 · Primary hospital source = Washington Hospital (Fremont) MRF
Reason: `/cms-hpt.txt` on washingtonhealth.com names the vendor MRF URL; asset verified as CMS v3.0.0 tall CSV,
`last_updated_on 2026-11-23`, Washington Township Hospital District, 2000 Mowry Ave Fremont CA 94538. See [[Sources]].

## 2026-12-10 · Pin GoDaddy TLS Root CA - R1 for the vendor host
apps.para-hcfs.com serves a chain ending in a 2025 GoDaddy root absent from curl/Node/macOS bundles. We pinned the root
downloaded from certs.godaddy.com (sha256 25:CF:3D:A8:…:71:9F, matched to the served chain) instead of disabling verification.

## 2026-12-10 · Public export allowlist = HCPCS Level II + revenue codes
Reason: CPT codes/descriptors are AMA-licensed; public availability ≠ redistribution permission. CPT rows stay local-only
(gated import). Public receipts show only allowlisted codes; other lines are reported as "not checked — reference not in public build".

## 2026-12-10 · Skills not reinstalled
`.claude/skills/{frontend-design,webapp-testing}` are byte-identical to anthropics/skills@c82f95bc9d46711013adb11f692bcd915f559ce0.
