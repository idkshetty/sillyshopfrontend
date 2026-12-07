// Project watermark: Vishnu Shetty | Silly Sensei
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

function collectJsFiles(dir, skipDirs = new Set()) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (skipDirs.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectJsFiles(full, skipDirs));
    } else if (/\.(?:m?js)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const files = [
  ...collectJsFiles('frontend', new Set(['vendor'])),
  ...collectJsFiles('backend', new Set(['node_modules', '.git', '.wrangler', 'tests'])),
  ...collectJsFiles('scripts')
];

let failed = false;
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  if (result.status !== 0) failed = true;
}
if (failed) process.exit(1);
console.log(`All ${files.length} application, backend and tooling JavaScript files passed syntax checks.`);
