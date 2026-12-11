'use client';
import { useEffect, useMemo, useState } from 'react';
import { analyze } from '../engine';
import type { AnalysisResult } from '../engine/types';
import type { ReferenceSnapshot } from '../schema/reference';
import type { Bill } from '../schema/bill';
import { applyConfirmations } from '../confirm/apply';
import { useWorksheet } from './store';

let snapshotPromise: Promise<ReferenceSnapshot> | null = null;
/** The permitted public seed (HCPCS Level II + synthetic only), verified by `pnpm data:verify`. Same-origin chunk. */
export function loadSnapshot(): Promise<ReferenceSnapshot> {
  snapshotPromise ??= import('../../data/seed/reference-snapshot.json').then((m) => (m.default ?? m) as unknown as ReferenceSnapshot);
  return snapshotPromise;
}

export function useSnapshot(): ReferenceSnapshot | null {
  const [snap, setSnap] = useState<ReferenceSnapshot | null>(null);
  useEffect(() => { let live = true; loadSnapshot().then((s) => live && setSnap(s)); return () => { live = false; }; }, []);
  return snap;
}

export type AnalysisState =
  | { status: 'empty' }
  | { status: 'loading' }
  | { status: 'invalid'; message: string }
  | { status: 'ready'; bill: Bill; result: AnalysisResult; snapshot: ReferenceSnapshot };

/** Runs the deterministic engine on every change, in the browser. Nothing is sent anywhere. */
export function useAnalysis(): AnalysisState {
  const { state } = useWorksheet();
  const snapshot = useSnapshot();
  return useMemo(() => {
    if (!state.bill || state.bill.lines.length === 0) return { status: 'empty' } as const;
    if (!snapshot) return { status: 'loading' } as const;
    try {
      const bill = applyConfirmations(state.bill, state.context);
      return { status: 'ready', bill, result: analyze(bill, snapshot), snapshot } as const;
    } catch (e) {
      return { status: 'invalid', message: e instanceof Error ? e.message : String(e) } as const;
    }
  }, [state.bill, state.context, snapshot]);
}
