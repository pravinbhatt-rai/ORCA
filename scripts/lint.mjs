import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const roots = ['bin', 'packages/daemon/src', 'packages/daemon/test', 'packages/dashboard/public', 'scripts'];
const files = [];
function collect(directory) {
  for (const name of readdirSync(directory)) {
    const path = resolve(directory, name);
    if (statSync(path).isDirectory()) collect(path);
    else if (/\.(?:mjs|js|cjs)$/.test(name)) files.push(path);
  }
}
for (const root of roots) collect(resolve(root));
let failures = 0;
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    failures++;
    process.stderr.write(`${file}\n${result.stderr || result.stdout}`);
  }
}
process.stdout.write(`Syntax lint: ${files.length - failures}/${files.length} JavaScript files parsed successfully.\n`);
if (failures) process.exitCode = 1;
