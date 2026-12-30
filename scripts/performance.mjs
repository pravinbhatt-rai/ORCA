import { DatabaseSync } from 'node:sqlite';
import { performance } from 'node:perf_hooks';
import { buildPlan } from '../packages/daemon/src/planner.mjs';

const iterations = Math.max(100, Math.min(100_000, Number(process.env.ORCA_BENCH_ITERATIONS) || 5_000));
const elapsed = (fn) => { const start = performance.now(); fn(); return performance.now() - start; };
const agents = ['planner', 'researcher', 'coder', 'reviewer'].map((id) => ({ id }));
const tasks = Array.from({ length: 8 }, (_, index) => ({ key: `node-${index}`, title: `Fixture task ${index}`, owner: agents[index % agents.length].id, depends: index ? [`node-${index - 1}`] : [] }));
const planningMs = elapsed(() => { for (let index = 0; index < iterations; index++) buildPlan('Research and implement a bounded coding task', 'planner', agents); });

const db = new DatabaseSync(':memory:');
db.exec('CREATE TABLE messages(id INTEGER PRIMARY KEY, body TEXT); CREATE TABLE blackboard(key TEXT PRIMARY KEY, value TEXT, version INTEGER NOT NULL);');
const insertMessage = db.prepare('INSERT INTO messages(body) VALUES(?)');
const selectMessage = db.prepare('SELECT body FROM messages WHERE id=?');
const upsertBlackboard = db.prepare('INSERT INTO blackboard(key,value,version) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET value=excluded.value,version=blackboard.version+1');
const messageWriteMs = elapsed(() => { db.exec('BEGIN'); for (let index = 0; index < iterations; index++) insertMessage.run(JSON.stringify({ index, text: 'controlled worker fixture' })); db.exec('COMMIT'); });
const messageReadMs = elapsed(() => { for (let index = 1; index <= iterations; index++) selectMessage.get(index); });
const blackboardMs = elapsed(() => { db.exec('BEGIN'); for (let index = 0; index < iterations; index++) upsertBlackboard.run(`fixture:${index % 100}`, JSON.stringify({ index })); db.exec('COMMIT'); });
db.close();

const rate = (count, milliseconds) => Math.round(count / Math.max(milliseconds / 1000, 0.000001));
const report = {
  mode: 'local-deterministic-microbenchmark',
  iterations,
  measured: {
    workflow_plan_construction: { operations: iterations, duration_ms: Number(planningMs.toFixed(3)), ops_per_second: rate(iterations, planningMs), note: 'In-process buildPlan; not daemon startup or persisted workflow execution.' },
    sqlite_message_insert: { operations: iterations, duration_ms: Number(messageWriteMs.toFixed(3)), ops_per_second: rate(iterations, messageWriteMs), note: 'In-memory SQLite; excludes disk contention and daemon event delivery.' },
    sqlite_message_read: { operations: iterations, duration_ms: Number(messageReadMs.toFixed(3)), ops_per_second: rate(iterations, messageReadMs), note: 'In-memory SQLite primary-key reads.' },
    sqlite_blackboard_upsert: { operations: iterations, duration_ms: Number(blackboardMs.toFixed(3)), ops_per_second: rate(iterations, blackboardMs), note: 'In-memory SQLite repeated upsert across 100 keys.' },
  },
  not_measured: ['model request throughput / tokens per second', 'model latency / memory usage', 'real MCP tool execution', 'daemon startup', 'dashboard rendering', 'disk-backed SQLite contention', 'GPU workloads'],
  targets: null,
  target_note: 'No performance target or improvement is claimed; this is a baseline microbenchmark for the current environment.',
};
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
