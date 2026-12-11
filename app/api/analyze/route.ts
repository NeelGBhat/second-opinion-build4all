import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ReferenceSnapshot } from '@/lib/schema/reference';
import { SampleRequest, analyzeSample } from '@/lib/api/sample-request';

const MAX_BODY = 16 * 1024;
let snapshot: ReferenceSnapshot | null = null;
function loadSnapshot(): ReferenceSnapshot {
  snapshot ??= ReferenceSnapshot.parse(JSON.parse(readFileSync(path.join(process.cwd(), 'data/seed/reference-snapshot.json'), 'utf8')));
  return snapshot;
}

const error = (status: number, code: string) => Response.json({ error: code }, { status, headers: { 'cache-control': 'no-store' } });

/** Server-side analysis for the three synthetic samples only. Real bills are never accepted here. */
export async function POST(request: Request) {
  if (!(request.headers.get('content-type') ?? '').startsWith('application/json')) return error(415, 'json_required');
  const text = await request.text();
  if (text.length > MAX_BODY) return error(413, 'too_large');
  let body: unknown;
  try { body = JSON.parse(text); } catch { return error(400, 'invalid_json'); }
  const parsed = SampleRequest.safeParse(body);
  if (!parsed.success) return error(400, 'invalid_request');
  try {
    return Response.json(analyzeSample(parsed.data, loadSnapshot()), { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    if (e instanceof RangeError) return error(400, 'unknown_line');
    throw e;
  }
}
