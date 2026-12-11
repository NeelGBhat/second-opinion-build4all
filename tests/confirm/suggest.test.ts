import { describe, it, expect } from 'vitest';
import { suggestUnit, suggestUnits } from '@/lib/confirm/suggest';
import { line, bill } from '../engine/fixtures';

describe('suggestUnit (description → drug unit, always flagged for confirmation)', () => {
  it.each([
    ['DIPHENHYDRAMINE HCL INJ UP TO 50 MG', '50 MG'],
    ['ONDANSETRON HCL INJECTION PER 1 MG', '1 MG'],
    ['LORAZEPAM INJ 2 MG', '2 MG'],
    ['NORMAL SALINE SOLUTION INFUS 250 CC', '250 ML'],
    ['KETOROLAC TROMETHAMINE 15MG INJ', '15 MG'],
    ['INSULIN 5 UNITS', '5 UNITS'],
    ['STERILE WATER/SALINE 10 ML', '10 ML'],
  ])('%s → %s', (d, u) => expect(suggestUnit(d)?.unit).toBe(u));
  it.each([
    'EMERGENCY DEPT VISIT LEVEL 4', 'X-RAY SHOULDER 2+ VIEWS', 'IV START KIT', 'ACETAMINOPHEN 325 MG/10 ML', 'DRUG 5 MG OR 10 MG', '',
  ])('no confident suggestion for %s', (d) => expect(suggestUnit(d)).toBeNull());
  it('suggests only for coded lines with no unit, and reports the matched text', () => {
    const b = bill([line({ id: 'L1', code: 'J1200', description: 'DIPHENHYDRAMINE INJ UP TO 50 MG', unit: null }), line({ id: 'L2', code: 'J1200', description: 'X 50 MG', unit: '50 MG' }), line({ id: 'L3', code: null, description: 'MISC 5 MG', unit: null })]);
    expect(suggestUnits(b)).toEqual({ L1: { unit: '50 MG', matched: 'UP TO 50 MG' } });
  });
});
