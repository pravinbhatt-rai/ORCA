import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { runMigrations } from '../src/migrations.mjs';

const cli = new URL('../../../bin/orca.mjs', import.meta.url);
function command(args, home, port = '59991') {
  return spawnSync(process.execPath, [cli.pathname, ...args], { encoding: 'utf8', env: { ...process.env, ORCHESTRA_HOME: home, ORCHESTRA_PORT: port } });
}

test('CLI help is available without credentials or daemon startup', () => {
  const home = mkdtempSync(join(tmpdir(), 'orca-cli-help-'));
  try {
    const result = command(['help'], home);
    assert.equal(result.status, 0, result.stderr);
    for (const phrase of ['start | stop | status | doctor', 'models list', 'mcp list', 'db backup']) assert.match(result.stdout, new RegExp(phrase.replaceAll('|', '\\|')));
  } finally { rm(home, { recursive: true, force: true }); }
});

test('CLI starts, reports and stops the local daemon', async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'orca-cli-daemon-'));
  const port = String(44000 + Math.floor(Math.random() * 12000));
  t.after(async () => { command(['stop'], home, port); await rm(home, { recursive: true, force: true }); });
  const started = command(['start'], home, port);
  assert.equal(started.status, 0, `${started.stderr}\n${started.stdout}`);
  const state = command(['status'], home, port);
  assert.equal(state.status, 0, state.stderr); assert.equal(JSON.parse(state.stdout).database, 'sqlite');
  for (const [args, expected] of [[['agents', 'list'], 'general'], [['agents', 'inspect', 'general'], 'item'], [['tools', 'list'], 'fs.read'], [['mcp', 'list'], null], [['models', 'list'], null], [['workflow', 'list'], null]]) {
    const listed = command(args, home, port);
    assert.equal(listed.status, 0, `${args.join(' ')}: ${listed.stderr}`);
    const value = JSON.parse(listed.stdout);
    if (expected === 'item') assert.equal(value.item.id, 'general');
    else if (expected) assert.ok(value.some((item) => item.id === expected), args.join(' '));
    else assert.ok(Array.isArray(value), args.join(' '));
  }
  const stopped = command(['stop'], home, port);
  assert.equal(stopped.status, 0, `${stopped.stderr}\n${stopped.stdout}`);
});

test('CLI database check, backup, and stopped-daemon restore preserve migrated data', async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'orca-cli-db-'));
  t.after(() => rm(home, { recursive: true, force: true }));
  const database = join(home, 'orchestra.sqlite'), backup = join(home, 'saved.sqlite');
  mkdirSync(home, { recursive: true });
  const db = new DatabaseSync(database); runMigrations(db);
  db.prepare('INSERT INTO tasks(id,title,status,owner,created_at) VALUES(?,?,?,?,?)').run('backup-fixture', 'Preserved data', 'todo', 'general', new Date().toISOString()); db.close();
  const checked = command(['db', 'check'], home);
  assert.equal(checked.status, 0, checked.stderr); assert.equal(JSON.parse(checked.stdout).ok, true);
  const backed = command(['db', 'backup', backup], home);
  assert.equal(backed.status, 0, backed.stderr); assert.equal(JSON.parse(backed.stdout).integrity, 'ok');
  const changed = new DatabaseSync(database); changed.prepare('DELETE FROM tasks WHERE id=?').run('backup-fixture'); changed.close();
  const restored = command(['db', 'restore', backup], home);
  assert.equal(restored.status, 0, `${restored.stderr}\n${restored.stdout}`);
  const verified = new DatabaseSync(database, { readOnly: true });
  assert.equal(verified.prepare('SELECT title FROM tasks WHERE id=?').get('backup-fixture').title, 'Preserved data');
  verified.close();
});
