// Fails (exit 1) when the API mock code reached the production bundle. Run by `npm run build` after `vite build`.
// Usage: node scripts/check-no-mock.mjs [dist-folder]   (default: dist)
// The mock layer carries a unique marker (api/mocks/registry.ts MOCK_MARKER) that appears in the output of any build
// that includes it.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const MARKERS = ['fizyoplan-api-mock-code-marker'];
const dist = process.argv[2] ?? 'dist';

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) yield* files(full);
    else yield full;
  }
}

let scanned = 0;
const hits = [];
for (const file of files(dist)) {
  if (!/\.(js|mjs|css|html|map)$/.test(file)) continue;
  scanned += 1;
  const text = readFileSync(file, 'utf8');
  for (const marker of MARKERS) {
    if (text.includes(marker)) hits.push(`${file}: ${marker}`);
  }
}

if (scanned === 0) {
  console.error(`check-no-mock: no files found in ${dist}; run it after "vite build"`);
  process.exit(1);
}
if (hits.length > 0) {
  console.error('check-no-mock: API mock code is in the production build:');
  for (const hit of hits) console.error(`  ${hit}`);
  process.exit(1);
}
console.log(`check-no-mock: ok (${scanned} files, no mock code in ${dist})`);
