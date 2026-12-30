import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import os from 'node:os';

const startedAt = new Date().toISOString();
const run = (name, command, args, options = {}) => {
  const result = spawnSync(command, args, { encoding: 'utf8', ...options });
  const output = `${result.stdout || ''}${result.stderr || ''}`.trim();
  const check = { name, status: result.status === 0 ? 'PASS' : 'FAIL', output, stdout: result.stdout || '', exit_code: result.status, signal: result.signal || null };
  process.stdout.write(`\n${check.status} ${name}${output ? `\n${output}\n` : '\n'}`);
  return check;
};
const checks = [];
checks.push(run('Lint', 'npm', ['run', 'lint']));
checks.push(run('Typecheck', 'npm', ['run', 'typecheck']));
checks.push(run('Build', 'npm', ['run', 'build']));
const tests = run('Unit and integration test suite', 'npm', ['test']);
const testsOutput = tests.output;
const lastCount = (key) => [...testsOutput.matchAll(new RegExp(`^# ${key} (\\d+)\\s*$`, 'gm'))].at(-1)?.[1];
tests.summary = { total: Number(lastCount('tests') || 0), passed: Number(lastCount('pass') || 0), failed: Number(lastCount('fail') || 0), skipped: Number(lastCount('skipped') || 0), skipped_tests: [...testsOutput.matchAll(/^\s*ok \d+ - (.+?) # SKIP.*$/gm)].map((match) => match[1]) };
checks.push(tests);
checks.push(run('Dependency vulnerability audit', 'npm', ['audit', '--audit-level=low']));
checks.push(run('Package validation', 'npm', ['pack', '--dry-run', '--ignore-scripts']));
checks.push(run('Deterministic routing evaluation', process.execPath, ['scripts/evaluate-routing.mjs']));
const performanceCheck = run('Local performance baseline', process.execPath, ['scripts/performance.mjs']);
try { performanceCheck.summary = JSON.parse(performanceCheck.stdout); } catch { performanceCheck.summary = null; performanceCheck.status = 'FAIL'; }
checks.push(performanceCheck);

const nativeSecrets = run(`Native ${process.platform} secret-store integration`, process.execPath, ['--test', 'packages/daemon/test/secrets-native.test.mjs'], { env: { ...process.env, ORCHESTRA_VERIFY_NATIVE_SECRETS: '1' } });
if (nativeSecrets.status === 'PASS' && /# skipped 1\b/.test(nativeSecrets.output)) nativeSecrets.status = 'SKIP';
checks.push(nativeSecrets);

const backlog = readFileSync(resolve('docs/IMPLEMENTATION_TODO.md'), 'utf8');
const openItems = [...backlog.matchAll(/^\s*- \[ \] (.+)$/gm)].map((match) => match[1]).filter((item) => !/^(Close every |Keep |Required local checks)/.test(item));
const completedItems = [...backlog.matchAll(/^\s*- \[x\] (.+)$/gim)].length;
const backlogCheck = {
  name: 'Implementation requirements audit',
  status: openItems.length ? 'FAIL' : 'PASS',
  output: openItems.length ? `${openItems.length} tracked implementation requirements remain open; ${completedItems} are closed.` : `All ${completedItems} tracked implementation requirements are closed.`,
};
checks.push(backlogCheck);
process.stdout.write(`\n${backlogCheck.status} ${backlogCheck.name}\n${backlogCheck.output}\n`);

const git = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' });
const dirty = spawnSync('git', ['status', '--porcelain'], { encoding: 'utf8' });
const environment = { node: process.version, npm: spawnSync('npm', ['--version'], { encoding: 'utf8' }).stdout.trim(), platform: process.platform, release: os.release(), architecture: process.arch, git_commit: git.status === 0 ? git.stdout.trim() : 'unavailable', git_worktree_dirty: Boolean(dirty.stdout.trim()), timestamp: startedAt };
const skipped = checks.filter((check) => check.status === 'SKIP').map((check) => check.name);
const failed = checks.filter((check) => check.status === 'FAIL').map((check) => check.name);
const performance = performanceCheck.summary;
const report = [
  '# Verification report', '', `Verification timestamp: ${startedAt}`, '',
  '## Environment', '', ...Object.entries(environment).map(([key, value]) => `- ${key}: ${value}`), '',
  '## Results', '', '| Check | Status |', '|---|---|', ...checks.map((check) => `| ${check.name} | ${check.status} |`), '',
  '## Test summary', '', `- Tests: ${tests.summary.total}`, `- Passed: ${tests.summary.passed}`, `- Failed: ${tests.summary.failed}`, `- Skipped: ${tests.summary.skipped}`, '',
  '## Security', '', `- Dependency audit: ${checks.find((check) => check.name === 'Dependency vulnerability audit')?.status || 'NOT RUN'}.`, '- Static security and adversarial tests are included in the test suite; this result does not prove the absence of untested vulnerabilities.', '',
  '## Performance baseline', '', performance ? `- Harness: ${performance.mode}; ${performance.iterations} local iterations.` : '- Performance harness did not produce valid JSON.',
  ...(performance ? Object.entries(performance.measured).map(([name, value]) => `- ${name}: ${value.duration_ms} ms, ${value.ops_per_second} ops/s (${value.note})`) : []),
  ...(performance?.not_measured || []).map((item) => `- Not measured: ${item}.`),
  '- No performance target or improvement is inferred from this microbenchmark.', '',
  '## Skipped and failed checks', '', ...(skipped.length ? skipped.map((item) => `- Skipped: ${item}.`) : ['- Skipped checks: none.']), ...(tests.summary.skipped ? [`- Test cases skipped: ${tests.summary.skipped}.`, ...tests.summary.skipped_tests.map((item) => `- Skipped test: ${item}.`)] : []), ...(failed.length ? failed.map((item) => `- Failed: ${item}.`) : ['- Failed checks: none.']), '',
  '## Outstanding implementation requirements', '', ...(openItems.length ? openItems.map((item) => `- [ ] ${item}`) : ['- None.']), '',
  '## Command output', '', ...checks.flatMap((check) => [`### ${check.name}`, '', '```text', check.output || '(no output)', '```', '']),
].join('\n');
mkdirSync(resolve('docs'), { recursive: true });
writeFileSync(resolve('docs/VERIFICATION_REPORT.md'), `${report}\n`);
if (checks.some((check) => check.status === 'FAIL')) process.exitCode = 1;
