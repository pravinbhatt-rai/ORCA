# ORCA Dependency Map

Audit date: 2026-12-30. This is a code/deployment dependency map, not a new dependency lockfile. Runtime status is PARTIAL unless stated otherwise.

## Direct package and runtime dependencies

| Dependency | Declared/observed version | Purpose | Status/risk |
|---|---|---|---|
| Node.js | `engines.node >=22`; tested on `v22.22.2` | ESM runtime, built-in HTTP/fetch/crypto/SQLite/child processes | PARTIAL: only one Node version exercised; `node:sqlite` emits experimental warning. |
| `@modelcontextprotocol/sdk` | `^1.32.2`, lock currently 1.32.2 | MCP Client, stdio and Streamable HTTP transport | PARTIAL: broad transitive dependency tree; required at daemon import time. |
| `playwright` | `^1.66.1`, lock currently 1.66.1 | Single Chromium browser engine for scoped browser/research tools and fixture tests | PARTIAL: Chromium is separately installed; browser tools are unavailable when its executable is absent. |
| npm | host 10.9.7 | dependency installation/scripts | UNVERIFIED across supported npm versions/platforms. |
| Built-in `node:sqlite` | Node 22 API | database sync API | PARTIAL: experimental warning under tested Node; API/runtime compatibility not tested across Node LTS versions. |
| Native OS tools | `swiftc`, macOS Security.framework; `secret-tool`; PowerShell/Credential Manager; Linux `bwrap`; macOS `/usr/bin/sandbox-exec`; Git | secret storage, sandbox and optional Git tool | UNVERIFIED outside host. Missing bwrap/sandbox availability causes tool failure; no doctor/preflight command. |

Playwright is now a direct runtime dependency for the single Chromium browser engine and controlled-site tests; Chromium itself is installed separately with `npx playwright install chromium`. There is no separate browser MCP server or Browser Use runtime. No bundler, TypeScript compiler, linter, packaging framework, OAuth SDK, OpenAI/Anthropic official SDK or native Ollama client is declared. Re-run `npm ls --all` and `npm audit` when dependency versions change.

## Security advisory check

`npm audit` on the current lockfile reports 0 vulnerabilities. `npm ls --depth=0` resolves MCP SDK 1.32.2 and Playwright 1.66.1. Audit was run against the present lockfile and registry, not a long-term guarantee. `scripts/verify.mjs` does not run `npm audit`, so future advisory status is not a CI gate.

## Module dependency graph

```mermaid
flowchart LR
  S[server.mjs] --> M[migrations.mjs]
  S --> C[core.mjs]
  S --> L[llm.mjs]
  S --> R[runtime.mjs]
  S --> CP[checkpoint-store.mjs]
  S --> SEC[secrets.mjs]
  S --> MCP[connectors/mcp-manager.mjs]
  S --> T[tool-registry.mjs]
  R --> C
  R --> T
  R --> E[errors.mjs]
  MCP --> T
  MCP --> L
  L --> NodeFetch[global fetch + DNS lookup]
  SEC --> OSVault[OS-specific helpers]
  CP --> Crypto[node:crypto + filesystem]
  R --> OSExec[child_process + sandbox tools]
  Dashboard[dashboard/public/app.js] -->|HTTP| S
  Tests[daemon/test/*.test.mjs] --> S
  Tests --> R
  Tests --> MCP
  Verify[scripts/verify.mjs] --> Build[package.json build]
  Verify --> Tests
  Verify --> Backlog[IMPLEMENTATION_TODO checkbox gate]
```

## Runtime call path and critical dependencies

| Stage | Entry point | Calls/reads | Result and dependency |
|---|---|---|---|
| Process boot | `server.mjs` top-level | `DatabaseSync`, `runMigrations`, `CheckpointStore.open`, `seed`, MCP manager | A missing SDK prevents startup because MCP manager is statically imported. Node >=22 is mandatory. |
| HTTP | `handle(req,res)` | parsed URL/body, SQLite helpers, `json`, audit/event emitters | Loopback-only server; no auth middleware. API handlers perform their own validation inconsistently. |
| Provider route | `ProviderManager.getDefault/getForProfile` | settings/providers rows, `secretStore.readSecret`, endpoint resolver, `fetch` | Default and per-agent profile selection; no explicit outbound dispatcher/DNS pinning. |
| Plan | `executeOrchestratedRun` | provider manager, `validatePlanOutput`, `buildPlan`, SQLite | LLM output is parsed/validated; heuristic fallback. Planner call is not connected to cancellation signal. |
| Scheduler | `executeOrchestratedRun` | parent `AbortSignal`, `Promise.allSettled`, AgentRuntime | Max 3 parallel ready workers and shared token budget; no cost/depth/retry policy. |
| Worker | `AgentRuntime.run` | provider adapter, profile, registry, policy config, approval wait, checkpoint | Uses model output and tools; routes all executable tools rather than selected route list or profile allowlist. |
| Tool call | `ToolRegistry.authorize/execute` | spec, policy, exact JSON argument hash, executor | Strong one-use grant for tool/name/args; agent allowlist gap is upstream. |
| MCP | `McpClientManager.start/call/stop` | `@modelcontextprotocol/sdk`, DB grant, registry | Stdio or HTTP server; same-user process; transport closes on stop; test covers basic fixture only. |
| Approval recovery | `CheckpointStore` + startup schedule | AES-GCM, key file, approval DB row, runtime resume | Exact approval continuation recovers; other in-flight state does not. |
| UI | `app.js` | `fetch('/api…')`, `EventSource` | 15 route views; still no full dashboard browser interaction suite. |
| Browser/research | `browser-automation.mjs` | `playwright`, `node:http`, `node:net`, DNS lookup | One headless Chromium engine; local proxy pins public destinations; tool registry mediates reads, downloads and approved submissions. |
| Verification | `scripts/verify.mjs` | spawn npm build/test, native secret test, parse TODO | Reports test status and fails while any tracked requirement remains; does not run audit/scale/browser suites. |

## Data dependencies and ownership

- `agents`, `skills`, `tools` are local SQLite catalog tables; seed currently provides five agents and five skill rows. Agent metadata includes allowed tool/skill JSON, but runtime does not apply those allowlists to built-in tools.
- `runs`, `subtasks`, `run_events`, `agent_messages`, `blackboard_entries`, `blackboard_acl`, `blackboard_history` hold orchestration state. Worker run scope is parent run; message cursor is keyed by run and agent.
- `approvals` and `runtime_checkpoints` are paired for runtime suspension. The checkpoint DB body is encrypted; approval preview arguments are stored redacted, hash is computed over original arguments.
- `providers` store nonsecret profile values and secret reference. Default provider ID is stored in `settings`; per-agent profile ID is in `agents.provider_id`; per-task override is in run routing JSON.
- `mcp_servers` store executable/URL, env variable names, explicit trust and agent grants. Tool schemas/source are imported into registry and mirrored in `tools`.
- `audit`, `settings_history`, `llm_calls`, `item_metrics`, `connectors`, `connector_grants`, `library_items`, `library_history`, `updates` exist in schema, but many do not have complete API workflows or operational metrics.

## Build and test dependency map

`npm run build` only invokes `node --check` on selected daemon modules and dashboard JavaScript. It does not import the full program, compile a bundle, typecheck, lint or package. `npm test` uses Node’s native test runner and includes HTTP tests that spawn a second daemon, fixture MCP processes and temporary SQLite DBs. One OS-native secret-store test skips unless verify enables it and host prerequisites are available. `npm run verify` executes build and tests serially, then native secret test and backlog checklist. It can fail despite all executed tests passing because the product backlog remains open.

## Configuration dependencies

| Setting | Consumer | Scope/validation |
|---|---|---|
| `ORCHESTRA_PORT` | `server.mjs` | Number conversion; defaults 4173. Host allow-list uses the resulting port. Invalid/out-of-range values are not explicitly normalized before listen. |
| `ORCHESTRA_HOME` | `server.mjs`, checkpoint store | SQLite/key directory; created 0700 and checkpoint store chmods it 0700. DB backup/restore is not built in. |
| `ORCHESTRA_WORKSPACE` | runtime, MCP manager, policy | Root for file/shell/MCP cwd checks and workspace policy. Defaults process cwd. |
| `ORCHESTRA_PROVIDER`, `ORCHESTRA_BASE_URL`, `ORCHESTRA_MODEL`, `ORCHESTRA_API_KEY` | `llm.mjs` | Environment provider selection; env read at startup. Remote profile endpoint safety differs from API configured profiles in validation paths. |
| `ANTHROPIC_API_KEY` | `providerFromEnv` | Creates Anthropic adapter only if configured. No live test. |
| Provider profile fields | API + ProviderManager | Stored SQLite except API key value; key in OS vault. Only Anthropic/OpenAI-compatible profile types accepted. |
| MCP `env_names`, `auth_env_name` | MCP manager | Explicit variable names; values pulled from daemon environment at connect. No per-server secret vault ref model. |

## Dependency risks and ordered treatment

1. Keep `npm audit` in CI/verify and review transitive updates; current snapshot is clean.
2. Make Node support explicit and test Node 22+ LTS matrix because SQLite is experimental on current host.
3. Minimize SDK transitive attack surface or isolate its HTTP/client functionality if SDK feature set becomes unnecessary.
4. Add a preflight/doctor command for Keychain, Secret Service, Credential Manager, sandbox executables, workspace permissions and port validity.
5. Add reproducible install/package artifacts and lockfile install test on macOS/Linux/Windows.

## Classification

- **COMPLETE:** No critical external/package subsystem is classified COMPLETE from this dependency audit because there is no supported-platform matrix and no release artifact verification.
- **PARTIAL:** Node/SDK dependency, build scripts, provider adapters, MCP tools, OS helpers and tests.
- **MISSING:** Extension/runtime packaging, desktop/OAuth connector dependencies and benchmark harness dependencies. Browser automation is present through Playwright, but dashboard E2E and hostile-site testing are not.
- **UNVERIFIED:** Dependency behavior on other Node/npm/OS versions and provider live interoperability.

## Phase 4/5 implementation dependencies

- `packages/daemon/src/server.mjs` composes planner, router, scheduler, migrations, providers, artifact storage and HTTP endpoints.
- `packages/daemon/src/intelligence.mjs` has no third-party runtime dependency; it provides deterministic understanding, BM25, memory filtering, vector search and evaluation.
- `packages/daemon/src/skill-files.mjs` parses local `SKILL.md` metadata and depends on filesystem reads; it does not execute scripts.
- `packages/daemon/src/workflow-engine.mjs` validates DAGs and task results; currently no JSON Schema library is used, which explains the shallow schema enforcement.
- `packages/daemon/src/runtime.mjs` supplies task execution, tool authorization, model calls, per-node timeout and token ceiling.
- SQLite migration 17 stores memory/embedding/routing evaluation metadata; migration 18 stores workflow controls/approvals/task history/artifact versions.
- Ollama and OpenAI-compatible adapters provide embeddings. No new third-party package was added for routing/workflow code.
