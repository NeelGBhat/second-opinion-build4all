/**
 * R10 routine-supply phrase list — PROJECT-AUTHORED HEURISTIC (Second Opinion, 2026-12-10).
 * Not taken from any payer or CMS rule. Hospitals often include routine supplies in room, visit or procedure
 * charges, but billing them separately can be legitimate. A match produces an informational question only.
 * Matching: whole words, case-insensitive, against the printed description.
 */
export const SUPPLY_PHRASES_VERSION = 'so-supplies-2026-12-10';
export const SUPPLY_PHRASES: string[] = [
  'GLOVES', 'GLOVE', 'GOWN', 'ALCOHOL PREP', 'ALCOHOL SWAB', 'COTTON BALL', 'GAUZE', 'TISSUE', 'BLANKET', 'PILLOW',
  'BANDAGE', 'BANDAID', 'ADHESIVE STRIP', 'TAPE', 'BEDPAN', 'URINAL', 'THERMOMETER', 'PULSE OX PROBE', 'ECG ELECTRODE',
  'IV START KIT', 'SALINE FLUSH', 'TOOTHBRUSH', 'SLIPPERS', 'ADMISSION KIT',
];
