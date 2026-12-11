import type { Bill } from '../schema/bill';
import type { ReferenceSnapshot } from '../schema/reference';
import type { AnalysisResult, EngineConfig } from './types';

export const ENGINE_VERSION = '0.0.0-red';

export const DEFAULT_CONFIG: EngineConfig = {
  r4_tolerance_cents: 1,
  price_tolerance_pct: 1,
  r9_ratio_threshold: 5,
  mrf_lookback_days: 365,
  supply_phrases: [],
};

export function analyze(bill: Bill, snapshot: ReferenceSnapshot, config: EngineConfig = DEFAULT_CONFIG): AnalysisResult {
  void bill; void snapshot; void config;
  throw new Error('analyze: not implemented');
}
