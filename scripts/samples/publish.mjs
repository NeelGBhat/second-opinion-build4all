// Copies rendered sample files that the UI serves (download / try-the-upload-path) into public/samples/<id>/.
import { copyFileSync, mkdirSync } from 'node:fs';
for (const id of ['A', 'B', 'C']) {
  mkdirSync(`public/samples/${id}`, { recursive: true });
  for (const f of ['bill.pdf', 'bill-scan.pdf', 'preview.png']) copyFileSync(`data/samples/${id}/${f}`, `public/samples/${id}/${f}`);
}
console.log('published samples A, B, C → public/samples/');
