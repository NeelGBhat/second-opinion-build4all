/**
 * Per-code licensing classification for the public-export allowlist.
 *
 * - CPT (Category I five digits, Category II/III and PLA four digits + F/T/U) is AMA-copyrighted.
 *   Public availability in a hospital or CMS file does not establish redistribution permission → LOCAL ONLY.
 * - HCPCS Level II D-codes are CDT (ADA-copyrighted) → LOCAL ONLY.
 * - Other HCPCS Level II codes (letter A–V except D + four digits) are maintained by CMS → PUBLIC.
 * See docs/Decisions.md "Public export allowlist".
 */
export type CodeClass = 'hcpcs_level2' | 'cpt' | 'cdt' | 'other';

export function classifyCode(code: string): CodeClass {
  const c = code.trim().toUpperCase();
  if (/^D\d{4}$/.test(c)) return 'cdt';
  if (/^[A-CE-V]\d{4}$/.test(c)) return 'hcpcs_level2';
  if (/^\d{5}$/.test(c) || /^\d{4}[FTU]$/.test(c)) return 'cpt';
  return 'other';
}

export function isPublicExportable(code: string): boolean {
  return classifyCode(code) === 'hcpcs_level2';
}
