#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, closeSync, copyFileSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const home = resolve(process.env.ORCHESTRA_HOME || join(homedir(), '.orchestra'));
const port = Number(process.env.ORCHESTRA_PORT || 4173);
const base = `http://127.0.0.1:${port}`;
const pidFile = join(home, 'orca.pid');
const logFile = join(home, 'orca.log');
const dbFile = join(home, 'orchestra.sqlite');
const wait = (ms) => new Promise((resolveWait) => setTimeout(resolveWait, ms));
const print = (value) => process.stdout.write(`${typeof value === 'string' ? value : JSON.stringify(value, null, 2)}\n`);
const fail = (message, code = 1) => { process.stderr.write(`${message}\n`); process.exitCode = code; };

function usage() {
  print(`ORCA local CLI

Usage: orca <command>
  start | stop | status | doctor | logs [lines] | verify
  models list | models discover [provider-id]
  agents list | agents inspect <agent-id>
  mcp list | mcp test <server-id>
  tools list
  run <task> [--wait]
  workflow list
  db backup [file] | db restore <file> | db check`);
}

async function status() {
  try { const response = await fetch(`${base}/api/status`, { signal: AbortSignal.timeout(1500) }); return response.ok ? await response.json() : null; }
  catch { return null; }
}

async function authenticatedApi() {
  const password = process.env.ORCHESTRA_DASHBOARD_PASSWORD || (existsSync(join(home, 'dashboard.password')) ? readFileSync(join(home, 'dashboard.password'), 'utf8').trim() : '');
  if (!password) throw new Error(`Dashboard password not found. Set ORCHESTRA_DASHBOARD_PASSWORD or read ${join(home, 'dashboard.password')}.`);
  const login = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ password }) });
  if (!login.ok) throw new Error(`Dashboard login failed (${login.status}).`);
  const session = await login.json();
  const cookie = login.headers.get('set-cookie')?.split(';', 1)[0];
  if (!cookie || !session.csrf_token) throw new Error('Daemon did not return an authenticated dashboard session.');
  return async (path, options = {}) => {
    const method = options.method || 'GET';
    const response = await fetch(`${base}/api${path}`, {
      ...options,
      headers: { ...(options.headers || {}), cookie, origin: base, ...(method === 'GET' ? {} : { 'content-type': 'application/json', 'x-csrf-token': session.csrf_token }) },
    });
    let result;
    try { result = await response.json(); } catch { result = { error: `HTTP ${response.status}` }; }
    if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : `Daemon request failed (${response.status}).`);
    return result;
  };
}

async function start() {
  if (await status()) { print(`ORCA is already running at ${base}`); return; }
  mkdirSync(home, { recursive: true, mode: 0o700 });
  const logFd = openSync(logFile, 'a', 0o600);
  const child = spawn(process.execPath, [join(root, 'packages/daemon/src/server.mjs')], { cwd: root, env: process.env, detached: true, stdio: ['ignore', logFd, logFd] });
  closeSync(logFd);
  child.unref();
  writeFileSync(pidFile, `${child.pid}\n`, { mode: 0o600 });
  try { chmodSync(pidFile, 0o600); } catch {}
  for (let attempt = 0; attempt < 100; attempt++) {
    const response = await status();
    if (response) { print(`ORCA started at ${base}\nData: ${home}\nLog: ${logFile}`); return; }
    await wait(100);
  }
  fail(`Daemon did not become ready. Check ${logFile}.`);
}

async function stop() {
  if (!existsSync(pidFile)) { print('No ORCA PID file found.'); return; }
  const pid = Number(readFileSync(pidFile, 'utf8').trim());
  if (!Number.isInteger(pid) || pid < 2) throw new Error('Invalid ORCA PID file.');
  const command = process.platform === 'win32'
    ? spawnSync('powershell.exe', ['-NoProfile', '-Command', `(Get-CimInstance Win32_Process -Filter 'ProcessId = ${pid}').CommandLine`], { encoding: 'utf8' }).stdout
    : spawnSync('ps', ['-p', String(pid), '-o', 'command='], { encoding: 'utf8' }).stdout;
  if (!command.includes(join(root, 'packages/daemon/src/server.mjs'))) {
    rmSync(pidFile, { force: true });
    throw new Error('PID file does not identify this ORCA daemon; it was removed without signalling the process.');
  }
  try { process.kill(pid, 'SIGTERM'); } catch (error) { if (error.code !== 'ESRCH') throw error; }
  for (let attempt = 0; attempt < 100; attempt++) {
    if (!await status()) { rmSync(pidFile, { force: true }); print('ORCA stopped.'); return; }
    await wait(100);
  }
  fail('ORCA did not stop within 10 seconds; inspect the process and log before forcing termination.');
}

async function dbCheck(file = dbFile) {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const result = db.prepare('PRAGMA integrity_check').all();
    const versions = db.prepare('SELECT max(version) AS version, count(*) AS migrations FROM schema_migrations').get();
    const ok = result.length === 1 && result[0].integrity_check === 'ok';
    return { ok, integrity: result.map((row) => row.integrity_check), schema_version: versions?.version ?? null, migrations: versions?.migrations ?? 0 };
  } finally { db.close(); }
}

async function backup(destination) {
  const { DatabaseSync } = await import('node:sqlite');
  const target = resolve(destination || join(home, `backup-${new Date().toISOString().replaceAll(':', '-')}.sqlite`));
  if (target === dbFile || target.startsWith(`${home}${process.platform === 'win32' ? '\\' : '/'}`) && basename(target) === basename(dbFile)) throw new Error('Backup destination must not replace the live database.');
  mkdirSync(dirname(target), { recursive: true });
  const db = new DatabaseSync(dbFile);
  try { db.prepare('VACUUM INTO ?').run(target); } finally { db.close(); }
  try { chmodSync(target, 0o600); } catch {}
  const check = await dbCheck(target);
  if (!check.ok) { rmSync(target, { force: true }); throw new Error(`Backup integrity check failed: ${JSON.stringify(check.integrity)}`); }
  print({ backup: target, integrity: check.integrity[0], schema_version: check.schema_version });
}

async function restore(source) {
  if (!source || !existsSync(source)) throw new Error('Provide an existing backup file.');
  if (await status()) throw new Error('Stop the ORCA daemon before restoring a database backup.');
  const check = await dbCheck(resolve(source));
  if (!check.ok) throw new Error(`Backup integrity check failed: ${JSON.stringify(check.integrity)}`);
  const staged = `${dbFile}.restore-${process.pid}`;
  copyFileSync(resolve(source), staged);
  const stagedCheck = await dbCheck(staged);
  if (!stagedCheck.ok) { rmSync(staged, { force: true }); throw new Error('Staged restore failed its SQLite integrity check.'); }
  if (existsSync(dbFile)) {
    const previous = `${dbFile}.pre-restore-${Date.now()}`;
    renameSync(dbFile, previous);
    for (const suffix of ['-wal', '-shm']) if (existsSync(`${dbFile}${suffix}`)) renameSync(`${dbFile}${suffix}`, `${previous}${suffix}`);
  }
  renameSync(staged, dbFile);
  print({ restored_from: resolve(source), schema_version: stagedCheck.schema_version, integrity: stagedCheck.integrity[0] });
}

async function runTask(task, shouldWait) {
  if (!task.trim()) throw new Error('Usage: orca run <task> [--wait]');
  const api = await authenticatedApi();
  const queued = await api('/runs', { method: 'POST', body: JSON.stringify({ task }) });
  print({ queued: true, run_id: queued.id, status: queued.status, dashboard: base });
  if (!shouldWait) return;
  while (true) {
    const run = await api(`/runs/${encodeURIComponent(queued.id)}`);
    if (['completed', 'failed', 'cancelled'].includes(run.status)) { print(run); if (run.status !== 'completed') process.exitCode = 2; return; }
    if (run.status === 'waiting_for_approval') { print({ run_id: queued.id, status: run.status, message: `Review pending actions in ${base}.` }); return; }
    await wait(1000);
  }
}

async function main(args) {
  const [command, subcommand, ...rest] = args;
  if (!command || command === 'help' || command === '--help' || command === '-h') return usage();
  if (command === 'start') return start();
  if (command === 'stop') return stop();
  if (command === 'status') { const value = await status(); if (!value) return fail(`ORCA is not responding at ${base}. Start it with: orca start`, 3); return print(value); }
  if (command === 'doctor') {
    const ollama = await fetch('http://127.0.0.1:11434/api/version', { signal: AbortSignal.timeout(1200) }).then(async (response) => response.ok ? response.json() : null).catch(() => null);
    let database = null; try { if (existsSync(dbFile)) database = await dbCheck(); } catch (error) { database = { ok: false, error: error.message }; }
    const diagnostics = { node: process.version, node_supported: Number(process.versions.node.split('.')[0]) >= 22, platform: process.platform, platform_release_tested_here: process.platform === 'darwin', data_directory: home, data_directory_exists: existsSync(home), daemon: await status(), database, ollama: ollama ? { reachable: true, version: ollama.version } : { reachable: false, url: 'http://127.0.0.1:11434' }, warning: process.platform === 'win32' ? 'Windows packaging/setup has not been verified in this release.' : process.platform === 'linux' ? 'Linux packaging/setup has not been verified in this release.' : null };
    print(diagnostics); if (!diagnostics.node_supported || (database && !database.ok)) process.exitCode = 1; return;
  }
  if (command === 'logs') { if (!existsSync(logFile)) return fail(`Log file not found: ${logFile}`, 3); const count = Math.max(1, Math.min(5000, Number(subcommand) || 100)); const lines = readFileSync(logFile, 'utf8').split(/\r?\n/); return print(lines.slice(-count).join('\n')); }
  if (command === 'verify') { const result = spawnSync('npm', ['run', 'verify'], { cwd: root, stdio: 'inherit' }); process.exitCode = result.status ?? 1; return; }
  if (command === 'run') return runTask(args.slice(1).filter((value) => value !== '--wait').join(' '), args.includes('--wait'));
  if (command === 'db') {
    if (subcommand === 'check') return print(await dbCheck());
    if (subcommand === 'backup') return backup(rest[0]);
    if (subcommand === 'restore') return restore(rest[0]);
    throw new Error('Usage: orca db check | backup [file] | restore <file>');
  }
  const api = await authenticatedApi();
  if (command === 'models' && subcommand === 'list') return print((await api('/models')).items);
  if (command === 'models' && subcommand === 'discover') {
    const providerId = rest[0];
    if (providerId) return print(await api(`/providers/${encodeURIComponent(providerId)}/models`, { method: 'POST', body: '{}' }));
    const providers = (await api('/providers')).items;
    const results = [];
    for (const provider of providers.filter((item) => item.enabled)) results.push({ provider_id: provider.id, result: await api(`/providers/${encodeURIComponent(provider.id)}/models`, { method: 'POST', body: '{}' }).catch((error) => ({ error: error.message })) });
    return print(results);
  }
  if (command === 'agents' && subcommand === 'list') return print((await api('/agents')).items);
  if (command === 'agents' && subcommand === 'inspect' && rest[0]) return print(await api(`/agents/${encodeURIComponent(rest[0])}`));
  if (command === 'mcp' && subcommand === 'list') return print((await api('/mcp/servers')).items);
  if (command === 'mcp' && subcommand === 'test' && rest[0]) return print(await api(`/mcp/servers/${encodeURIComponent(rest[0])}/test`, { method: 'POST', body: '{}' }));
  if (command === 'tools' && subcommand === 'list') return print((await api('/tools')).items);
  if (command === 'workflow' && subcommand === 'list') return print((await api('/workflows')).items);
  throw new Error(`Unknown or incomplete command: ${[command, subcommand].filter(Boolean).join(' ')}. Run "orca help".`);
}

main(process.argv.slice(2)).catch((error) => fail(error.message));
