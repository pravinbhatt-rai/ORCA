# ORCA Architecture Audit

Audit date: 2026-12-30. This document describes the implementation in this checkout, not the aspirational platform brief. Subsystem statuses use the requested COMPLETE / PARTIAL / MISSING / UNVERIFIED scale.

## System shape

```mermaid
flowchart TD
  UI[Static dashboard<br/>dashboard/public] -->|same-origin HTTP + SSE| HTTP[Loopback Node HTTP server]
  HTTP --> API[Route handlers<br/>server.mjs]
  API --> DB[(SQLite WAL<br/>catalog, runs, approvals, events)]
  API --> PM[ProviderManager]
  PM --> MOCK[MockProvider]
  PM --> OAI[OpenAI-compatible fetch adapter]
  PM --> ANT[Anthropic fetch adapter]
  API --> ORCH[Supervisor planner and scheduler]
  ORCH --> RT[AgentRuntime workers]
  RT --> ROUTER[Lexical catalog router]
  RT --> POLICY[Policy decision + approval gate]
  POLICY --> REG[ToolRegistry<br/>schema + one-use grant]
  REG --> FS[Workspace filesystem tools]
  REG --> SHELL[OS sandbox shell runner]
  REG --> MCP[MCP imported tools]
  MCP --> STDIO[Trusted stdio child process]
  MCP --> HTTPMCP[Streamable HTTP server]
  API --> CK[Encrypted approval checkpoints]
  CK --> DB
  API --> AUD[Audit table and run event log]
```

The dashboard uses the same origin as the server. The service binds to `127.0.0.1`; Host/Origin checks and local reachability form the current boundary. SQLite uses WAL and migrations 1–16. Node’s built-in `node:sqlite` emits an experimental warning on Node 22.

## Runtime request paths

### New orchestration run

1. `POST /api/runs` validates a task, gets a route decision, validates optional agent/provider assignment, persists a queued parent run and schedules `executeOrchestratedRun` (`server.mjs:88–92, 273–279`).
2. Unless a manual agent/workflow plan is used, `executeOrchestratedRun` asks the selected provider for bounded JSON plan text. `validatePlanOutput` rejects unknown agents, invalid keys/dependencies, cycles and plans over eight items; invalid output falls back to `buildPlan` (`server.mjs:101–117`, `planner.mjs:1–33`).
3. The scheduler executes dependency-ready groups, at most three workers globally, supports conditional nodes and bounded retry of failures without non-read side effects. Workers share run token/step accounting and persist child runs, subtasks, result blackboard rows, messages and parent timeline events (`server.mjs:161–270`).
4. Each worker calls `AgentRuntime.run`. It applies profile tool/MCP/tier/skill limits, chooses a provider, sends messages and registry tool schemas, consumes model text/tool calls, enforces policy and stores context/results (`runtime.mjs`).
5. The worker tool registry checks input schema, computes policy from tool tier/risk, taint and context, issues a one-use grant bound to tool name and `hashArgs(args)`, dispatches once, and validates output (`tool-registry.mjs:50–73`).

The model is genuinely used when a provider is configured: planner text determines a validated plan and worker text/tool calls determine actions. The default `MockProvider` is intentionally offline. Phase 3 applies agent profile tool allowlists and supplies assigned active skill bodies; the router's selected tools are not itself the allowlist source. A fake provider integration verifies that generated tool calls reach runtime policy and execution.

### Provider selection

- Per-task `provider_id` is attached to the run decision and used for planning plus workers unless a workflow-step override takes precedence (`server.mjs:69–75, 101–109, 136–149`).
- Per-agent `provider_id` is loaded into the runtime profile and used when no higher priority override exists (`runtime.mjs:103–115`).
- Automatic category routing is a name/model heuristic for researcher/coder/reviewer profiles; otherwise default profile/env provider applies (`server.mjs:69–75`, `llm.mjs:71–87`).
- Fake OpenAI-compatible integration tests demonstrate default/profile/agent/task selection reaching requests and token counters. No real provider was used.

Native Ollama, streaming and model catalog details: `llm.mjs` has a native Ollama transport for `/api/version`, `/api/tags`, `/api/show`, `/api/chat`, `/api/embed`, and `/api/ps`; its chat path supports NDJSON streaming, tools, JSON mode, `keep_alive`, cancellation and usage. OpenAI-compatible models use `/models` discovery and SSE chat streaming where supported. Both adapters return normalized text/tool-call/usage/provider/model/finish/latency/stream fields. Migration 12 adds `model_catalog`, provider context/output/concurrency/capability columns, and `local_only`. Provider model refresh persists discovery records, and Settings can enable local-only routing. The `/verify` endpoint runs non-destructive text, JSON, tool-call/round-trip, streaming, cancellation-signal, and usage probes and persists results. A model with a discovered `supports_tools: false` is blocked from tool-using worker execution. Cancellation is tested with a pre-aborted signal rather than an in-flight server cancellation; long-context/error-classification probes are marked skipped. Manual catalog edits, profile concurrency enforcement, retry policy, complete response metadata, OpenAI and Google SDK adapters, and the other requested cloud-specific implementations remain unfinished.
- Local-only rejects a remote provider assignment during planner and worker provider selection, and blocks remote test, model discovery, and verification requests. Local profiles are Ollama and compatible providers configured with loopback base URLs; mock remains available. This is a routing guard, not an outbound network firewall. A successful non-destructive tool probe marks a model verified-agentic; provider-declared capability alone remains unverified.

### Approval suspension and recovery

`runtime.mjs:204–230` computes a hash from exact parsed model arguments, stores a redacted argument preview and encrypted checkpoint, emits `approval.requested`, awaits or resumes the decision, recomputes the hash, re-evaluates policy, and asks the registry for an approval-bound one-use grant. File replay captures a before image and recognizes an already-applied result. `CheckpointStore` seals state with AES-256-GCM under a random mode-0600 key in the private data directory. Startup recovers checkpointed approvals and certain parents (`server.mjs:187–242, 428–432`).

General in-flight runs do not have equivalent durable checkpoints. A crash during a planner call or a child run can leave stale statuses or duplicate work. Graceful shutdown does not first abort all background controllers.

## Component map and status

| Component | Source | Status | Responsibility and limits |
|---|---|---|---|
| HTTP daemon/API | `packages/daemon/src/server.mjs` | PARTIAL | Loopback API/static files, SSE, persistence, workflow and profile endpoints; no actual identity/auth; handlers are concentrated in one large file. |
| Policy/router primitives | `packages/daemon/src/core.mjs` | PARTIAL | Redaction, taint wrapper, allow/ask/deny policy, workspace overrides and lexical router; router is not BM25. |
| Provider abstraction | `packages/daemon/src/llm.mjs` | PARTIAL | Mock, native Ollama, OpenAI-compatible, Anthropic, streaming, normalized responses, discovery and harmless capability verification; dedicated provider-family adapters, retries, in-flight cancellation proof and complete metadata remain open. |
| Planner | `packages/daemon/src/planner.mjs` | PARTIAL | Static website/research heuristic plus bounded JSON plan validator; no independent family/router stage. Research templates use parallel researcher profiles and source-ID verification. |
| Agent contracts and specialist registry | `packages/daemon/src/agent-contract.mjs`, `server.mjs` | PARTIAL | Validated role, responsibility, evaluation, schema, permission, model/MCP/skill and budget fields; API managed, no dashboard editor/version history. |
| Agent runtime | `packages/daemon/src/runtime.mjs` | PARTIAL | Bounded provider/tool loop, profile capability enforcement, delegation, messaging, approval and blackboard; no independent verification or generic crash continuation. |
| Tool registry | `packages/daemon/src/tool-registry.mjs` | PARTIAL | Input/output schemas, risk/source, availability and grant binding; coverage is strong for built-ins, but per-agent built-in policy allowlists are absent. |
| Browser and research | `packages/daemon/src/browser-automation.mjs` | PARTIAL | Playwright Chromium, proxied public navigation, isolated sessions, source provenance, constrained downloads and approval-bound form actions; broad hostile-site and crash coverage remains open. |
| MCP | `packages/daemon/src/connectors/mcp-manager.mjs` | PARTIAL | stdio and Streamable HTTP, trust/enablement, CRUD, discovery, central registry dispatch, scoped grants, taint, audit, cancellation and reconnect scheduling; same-OS-user execution and incomplete recovery/collision testing. |
| Persistence/migrations | `packages/daemon/src/migrations.mjs` | PARTIAL | SQLite schema v1–v19 with per-version transaction, model catalog, collaboration state and research source provenance; full historical DB matrix and backup/rollback are missing. |
| Checkpoint store | `packages/daemon/src/checkpoint-store.mjs` | PARTIAL | Authenticated encrypted approval continuation only; key beside DB and no general scheduler checkpoint. |
| Native secrets | `packages/daemon/src/secrets.mjs` | PARTIAL | Keychain/Secret Service/Credential Manager adapters plus VS Code adapter interface; real verification only macOS. |
| Dashboard | `packages/dashboard/public/index.html`, `app.js`, `style.css` | PARTIAL | Canvas/workflows/provider/runs/tasks and MCP server/tool/grant controls call APIs; connector inventory reflects MCP and built-ins, while native connector setup and several other catalog controls remain unavailable; no browser E2E. |
| Build/verify | `package.json`, `scripts/verify.mjs` | PARTIAL | Syntax checks, Node suite, host native vault and open-backlog gate; no packaging, lint/typecheck, browser, scale or dependency audit gate. |

## Persistence model

Migration 1 defines the original core tables. Migrations 2–11 add checkpoints, connector/library/metrics/update tables, policy/session fields, message cursors, provider settings, blackboard ACL/history, workflows, MCP servers/transports and agent/runtime columns. Migration 12 adds the model catalog, provider metadata fields and local-only setting. Migration 13 adds discovered-tool schemas, provenance/availability, connector capability metadata and scoped MCP/connector grants. Each migration body and version insert run inside `BEGIN IMMEDIATE` and commit/rollback. The runner identifies an old inline schema by the presence of an `agents` table and marks v1 applied; this is not a full schema fingerprint. Tests exercise a synthetic inline-shaped database and data retention for selected rows, not all supported historical production snapshots.

SQLite persists tool event timeline, runs, workers/subtasks, messages/acknowledgements, blackboard, delegation requests, structured results, and provider counters. Session approval grants are held in process memory, while workspace policy is stored. There is no multi-user isolation or schema-level ownership model. See [COLLABORATION.md](COLLABORATION.md) for collaboration details and limits.

## Trust boundaries

- **Browser/local process → API:** loopback bind, Host allow-list, bootstrap password session cookie, strict same-origin mutation checks and per-session CSRF token. Persisted records are still shared between authenticated local sessions; there is no multi-user ACL.
- **LLM → tools:** treated as untrusted; schema validation and policy/approval are enforced centrally. The agent-specific allowlist is currently not part of that enforcement.
- **Tool/MCP/provider content → model:** wrapped as untrusted in runtime context. This is an instruction-boundary hint, not a substitute for output sanitization or permissions.
- **Filesystem:** path resolution checks workspace root and symlinks, but check/use race and overwrite review remain concerns.
- **Shell:** argument-array subprocess under sandbox-exec (Darwin) or bubblewrap (Linux), network disabled, workspace write scope, timeout/output ceiling; test coverage is Darwin-only and there are no CPU/memory quotas.
- **MCP:** servers must be explicitly trusted and agent-granted. Stdio process is still same-user code, not OS-isolated.
- **Secrets:** provider key references live in SQLite; values go to platform helper via stdin and are stored in OS vault. Checkpoint encryption key is a file under the same data directory.

## Current operational limits

No native GitHub/Gmail/Drive/Calendar/Slack/Discord/Notion/API-key/OAuth connector, desktop automation, updater, extension, remote/team service, lifecycle mutation, skill loader/versioning/rollback, router golden set, or workload benchmark exists. Browser automation is implemented as a Playwright Chromium adapter with SSRF-restricted proxying and source provenance; it has controlled fixture tests but no full dashboard E2E or hostile-site assurance. MCP connectors are executable through the central runtime; see `CONNECTORS.md` and `RESEARCH.md` for exact scope and limitations.

See [`MASTER_TECHNICAL_AUDIT.md`](./MASTER_TECHNICAL_AUDIT.md), [`DEPENDENCY_MAP.md`](./DEPENDENCY_MAP.md), and [`SECURITY_AUDIT.md`](./SECURITY_AUDIT.md) for findings and remediation priorities.

## Phase 4 intelligence path

The daemon routes tasks through `intelligence.mjs`: deterministic understanding + BM25 agent/tool/skill ranking → availability, provider/model and permission filtering → explained route decision → runtime context assembly. Capability discovery derives from executable `ToolRegistry` entries. Memory lookup applies scope/expiry/sensitivity filters before BM25 or model-versioned embedding search. Bundled skills use `SKILL.md` metadata and remain instruction-only. See [INTELLIGENCE.md](./INTELLIGENCE.md) for statuses and unsupported paths.

## Phase 5 workflow path

`workflow-engine.mjs` validates definitions and completion criteria. `server.mjs` persists a workflow as the parent run plus one `subtasks` row per DAG node; state changes include history and idempotency key. The scheduler admits dependency-ready waves with a fixed limit of three, shares run token accounting, passes node timeout/token ceilings to `AgentRuntime`, verifies structured results, and blocks ambiguous interrupted nodes after restart. Approval actions persist exact argument/context digests. Workspace artifacts are hashed and versioned. The dashboard exposes pause/resume/cancel/retry and artifact records. See [WORKFLOWS.md](./WORKFLOWS.md) for limitations.
