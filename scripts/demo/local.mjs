// demo:local — production build served locally (the filming backup). Builds once if needed, then prints the URL.
import { execSync, spawn } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
const port = Number(process.env.PORT ?? 3000);
const built = existsSync('.next/BUILD_ID');
const stale = built && ['app', 'components', 'lib', 'data/seed', 'public'].some((d) => statSync(d).mtimeMs > statSync('.next/BUILD_ID').mtimeMs);
if (!built || stale || process.argv.includes('--rebuild')) {
  console.log(built ? 'Sources changed since the last build: rebuilding…' : 'Building the production app (first run)…');
  execSync('pnpm build', { stdio: 'inherit' });
}
const url = `http://localhost:${port}`;
console.log(`\n  Second Opinion (local, production build)\n  Open: ${url}\n  Sample bill A: ${url}/upload  → "Use sample A"\n  Stop: Ctrl+C\n`);
spawn('pnpm', ['exec', 'next', 'start', '--port', String(port)], { stdio: 'inherit' }).on('exit', (c) => process.exit(c ?? 0));
