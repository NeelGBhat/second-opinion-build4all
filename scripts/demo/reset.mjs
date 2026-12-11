// demo:reset — restore only demo state: re-publish the committed sample fixtures to public/samples and clear
// local QA/recording leftovers. The app itself keeps nothing between page loads (no storage), so a reload is a reset.
import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
execSync('node scripts/samples/publish.mjs', { stdio: 'inherit' });
for (const d of ['test-results', 'reports/e2e']) rmSync(d, { recursive: true, force: true });
console.log(`
  Demo state reset.
  · Sample files in public/samples match data/samples (A, B, C).
  · In the browser: reload the tab or click "Choose a different bill". Nothing is stored, so nothing else to clear.
  · Start locally: pnpm demo:local   ·   Check: pnpm demo:check
`);
