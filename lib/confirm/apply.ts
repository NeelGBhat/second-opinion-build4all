/** Apply the patient's Confirm-screen answers to a draft bill. Pure; records every line edit in provenance. */
import { Bill, type BillLine, type LineKind } from '../schema/bill';

export type Confirmations = {
  reference_facility_id: string | null;
  hospital_name?: string | null;
  setting: Bill['setting'];
  component: Bill['component'];
  payer: Bill['payer'];
  self_pay_confirmed: boolean;
  completeness: Bill['completeness'];
  service_from: string | null;
  service_to: string | null;
  admit_date?: string | null;
  discharge_date?: string | null;
  line_units?: Record<string, string | null>;
  line_kinds?: Record<string, LineKind>;
};

export function applyConfirmations(draft: Bill, c: Confirmations): Bill {
  const lines: BillLine[] = draft.lines.map((l) => {
    let next = l;
    const edit = (field: 'unit' | 'kind', value: unknown) => {
      if (next[field] === value) return;
      next = { ...next, [field]: value, provenance: { ...next.provenance, edited: [...new Set([...next.provenance.edited, field])] } };
    };
    if (c.line_units && l.id in c.line_units) edit('unit', c.line_units[l.id]);
    if (c.line_kinds && l.id in c.line_kinds) edit('kind', c.line_kinds[l.id]);
    return next;
  });
  return Bill.parse({
    ...draft,
    hospital_name: c.hospital_name ?? draft.hospital_name,
    reference_facility_id: c.reference_facility_id,
    setting: c.setting, component: c.component, payer: c.payer,
    self_pay_confirmed: c.payer === 'self_pay' && c.self_pay_confirmed,
    completeness: c.completeness,
    service_from: c.service_from, service_to: c.service_to,
    admit_date: c.admit_date ?? draft.admit_date, discharge_date: c.discharge_date ?? draft.discharge_date,
    lines,
  });
}

/** Edit one line field (the signature moment) and mark it edited. Returns a new bill. */
export function editLine<K extends keyof BillLine>(bill: Bill, id: string, field: K, value: BillLine[K]): Bill {
  return {
    ...bill,
    lines: bill.lines.map((l) => (l.id !== id ? l : { ...l, [field]: value, provenance: { ...l.provenance, edited: [...new Set([...l.provenance.edited, String(field)])] } })),
  };
}
