/**
 * Drug-quantity units for comparing a hospital chargemaster item (CMS HPT v3 drug_unit_of_measurement +
 * drug_type_of_measurement) with a Medicare billing unit (ASP "HCPCS Code Dosage", e.g. "15 MG").
 * Only exact dimension matches are comparable; anything unparseable is incomparable (null).
 */
export type Dimension = 'mg' | 'g' | 'ml' | 'unit' | 'iu' | 'each';
export type Measure = { qty: number; dim: Dimension };

const HPT_TYPES: Record<string, Dimension> = { ME: 'mg', GR: 'g', GM: 'g', ML: 'ml', UN: 'unit', F2: 'iu', EA: 'each' };

export function fromHptDrugUnit(qty: string | null, type: string | null): Measure | null {
  if (!qty || !type) return null;
  const dim = HPT_TYPES[type.trim().toUpperCase()];
  const n = Number(qty);
  if (!dim || !Number.isFinite(n) || n <= 0) return null;
  return normalize({ qty: n, dim });
}

/** Parse a simple ASP dosage like "15 MG", "1000 CC", "10 UNITS", "0.1 MG", "1 G". Compound dosages → null. */
export function parseDosage(text: string | null): Measure | null {
  if (!text) return null;
  const m = /^\s*(\d+(?:\.\d+)?)\s*(MG|G|GM|GRAM|ML|CC|UNITS?|IU|EACH|EA)\s*$/i.exec(text);
  if (!m) return null;
  const u = m[2].toUpperCase();
  const dim: Dimension = u === 'MG' ? 'mg' : u === 'G' || u === 'GM' || u === 'GRAM' ? 'g' : u === 'ML' || u === 'CC' ? 'ml'
    : u === 'IU' ? 'iu' : u === 'EACH' || u === 'EA' ? 'each' : 'unit';
  return normalize({ qty: Number(m[1]), dim });
}

function normalize(m: Measure): Measure {
  return m.dim === 'g' ? { qty: round6(m.qty * 1000), dim: 'mg' } : { qty: round6(m.qty), dim: m.dim };
}
const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

/** How many billing units one item contains, or null if dimensions differ / not a whole-ish ratio. */
export function unitsPerItem(item: Measure | null, billingUnit: Measure | null): number | null {
  if (!item || !billingUnit || item.dim !== billingUnit.dim || billingUnit.qty <= 0) return null;
  return round6(item.qty / billingUnit.qty);
}

export function formatMeasure(m: Measure | null): string {
  if (!m) return 'unknown unit';
  const label = { mg: 'mg', g: 'g', ml: 'mL', unit: 'units', iu: 'IU', each: 'each' }[m.dim];
  return `${m.qty} ${label}`;
}
