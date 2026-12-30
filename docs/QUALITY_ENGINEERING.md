# Phase 9 Quality Engineering and Production Reliability

## Current status

**PARTIAL.** ORCA now has a deterministic test pyramid entry point, GitHub Actions workflow, a static routing/policy benchmark, a local microbenchmark baseline, and a single verification report generator. Existing tests cover contracts, providers through local fixtures, MCP, workflows, collaboration, security, dashboard and controlled browser E2E behavior. No cloud credentials are required for the default suite.

This is not a full model-quality or production-reliability certification. The routing benchmark does not execute an agent or model. The performance script measures in-process plan construction and in-memory SQLite only. Model quality/latency/memory, real MCP throughput, disk contention, daemon startup, dashboard rendering, and scale remain unmeasured. No quality thresholds or performance gains are claimed.

## Test pyramid and commands

| Layer | Command / evidence | Meaning |
|---|---|---|
| Static syntax lint | `npm run lint` | Runs `node --check` on JavaScript/MJS source, test, dashboard and script files. It is not a style or semantic linter. |
| Typecheck | `npm run typecheck` | Current project typecheck maps to the build syntax checks; this project has no TypeScript compiler step. |
| Unit and contract | `npm run test:unit` | Core policy, schemas, agents, router/planner, LLM request contracts, tools, secrets and workflow primitives. |
| Integration and E2E | `npm run test:integration` | Daemon/server, MCP, workflow/collaboration, security APIs, browser/dashboard and persistence tests with local fixtures. |
| Full required suite | `npm test` | All automated Node tests, run serially to reduce browser/daemon fixture resource contention; provider credentials are not needed. Two opt-in tests may be skipped depending on environment. |
| Dependency security | `npm audit` | Checks the lockfile dependency tree against the npm advisory database. |
| Routing evaluation | `npm run evaluate:routing` | Runs `benchmarks/tasks.json`; zero provider calls and no task execution. Reports agent selection, tool-recall and policy-case results only. |
| Performance baseline | `npm run benchmark` | Measures local plan construction and in-memory SQLite message/blackboard operations. Values are environment-specific baselines, not production SLOs. |
| Release verification | `npm run verify` | Runs lint, typecheck, build, all tests, dependency audit, deterministic routing evaluation, performance baseline, native secret-store check and the tracked implementation backlog gate. It writes `docs/VERIFICATION_REPORT.md`. |

`npm run verify` returns nonzero when any command fails or when implementation backlog requirements remain open. It does not edit the backlog. The report includes the skipped test count and raw test output, security/dependency result, performance measurements, environment, commit hash and timestamp.

## Benchmark dataset

`benchmarks/tasks.json` contains ten representative prompts for simple local assistance, research, coding, data analysis, document processing, delegation, parallel work, permission-sensitive actions, unavailable capabilities, and recovery. `scripts/evaluate-routing.mjs` records whether lexical routing matches expected agents/tools and whether the sensitive policy fixture asks for approval. The report explicitly leaves completion, correctness, delegation success, human intervention, latency, and resource usage null because this harness does not execute agents.

In the 2026-12-30 verification run, routing matched the dataset's expected agent on **2/10 (20%)**, expected tools on **6/10 (60%)**, and the explicit policy fixture on **1/1 (100%)**. This is a baseline that exposes a routing-quality gap; it is not a passing quality threshold.

To compare models, use the actual ORCA runtime with configured local providers and a separately versioned workload set. Record model/provider identity, prompt and tool-call validity, structured-output validity, task-specific independent checks, context size, latency, token rate when supplied, and process memory. No comparative model results are included here because no configured model evaluation was run.

## Performance baseline interpretation

`scripts/performance.mjs` uses 5,000 iterations by default, a local in-process planning helper, and SQLite `:memory:` tables. It does not measure scheduler contention, on-disk WAL behavior, worker message delivery, MCP, model API throughput, or browser rendering. The output labels these missing measurements. Run the command on the target release hardware before setting targets; comparisons need the same machine, Node version, dataset, database mode, and workload.

## CI

`.github/workflows/ci.yml` uses Node 22 and `npm ci`; it runs syntax lint, typecheck, build, deterministic unit/contract and integration/E2E tests, routing/performance harnesses, package dry-run validation, and `npm audit`. Live external-site and native platform checks remain opt-in/environment-dependent. No paid API credentials or physical GPU are required for required CI jobs.

## Reliability coverage still required

- Full daemon crash/restart matrix while tasks are running, including SQLite lock and corruption injection.
- Provider disconnection and Ollama restart tests against controlled process fixtures.
- MCP crash/reconnect and malformed response recovery under repeated failures.
- Connector unavailable/recovery and dashboard reconnect/missed-event tests across the full UI.
- Disk-backed SQLite contention and migration/backup recovery.
- Real model comparison suite with independent scoring and reproducible ORCA workloads.
- Production-like workflow, model, MCP, database, and dashboard performance benchmarks with targets derived from repeated baselines.
- Clean-checkout launch smoke and packaged installation test on every supported OS.

Until those checks exist and pass, Phase 9 is **PARTIAL**.
