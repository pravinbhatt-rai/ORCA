# ORCA Master Technical Audit

## Phase 3 collaboration update (2026-12-30)

The collaboration engine is **PARTIAL**. `agent-contract.mjs` validates profile contracts; startup/API code in `server.mjs` seeds specialists and persists profile fields; `executeOrchestratedRun` retains the existing dependency scheduler, adds conditional nodes, bounded retry, shared accounting and parent synthesis; `runDelegatedAgent` enforces delegation policy and persists child traces; `AgentRuntime.run` enforces profile capabilities and dispatches delegation, acknowledgements and CAS blackboard writes. Exact implementation details and limits are in [`COLLABORATION.md`](COLLABORATION.md).

Current tests prove parallel fake-provider execution, a skipped conditional branch, exact-argument approval and restricted delegation, cycle rejection, read-only retry, active child cancellation, token budget exhaustion, message acknowledgement/redelivery, and stale blackboard version rejection. They do not prove autonomous supervisor review, independent evidence validation, generic in-flight worker recovery after crash, or load/performance targets. Structured results deliberately remain unverified.

Phase 6 closure (see the evidence matrix below): mandatory browser and research requirements are **COMPLETE**. Latest `npm test`: **80 total, 78 passed, 0 failed, 2 skipped**; the external IANA test separately passed when enabled. Build and audit passed; the verification script exits 1 only at the unchanged repository backlog gate (38 open, 20 closed). Broad dashboard-wide E2E and performance benchmarks remain open.

Audit date: 2026-12-30 07:16 UTC  
Scope: source, tests, migrations, HTTP API, dashboard, providers, orchestration, policy, MCP, configuration, scripts, dependencies, and all tracked documentation/backlog in this checkout. The initial Phase 1/2 audit was read-only; Phase 3 implementation changes are summarized above and reflected in current status notes below.

## Executive summary

ORCA is a runnable, single-user, loopback workbench with SQLite persistence, a deterministic local fallback provider, two remote provider adapters, a supervised worker scheduler, a policy-gated tool registry, encrypted approval continuations, MCP transports, and a broad static dashboard. The implementation is materially beyond a UI-only prototype: model-generated planning and worker responses are used in execution, fake OpenAI-compatible and MCP servers are exercised, and daemon restart during an approval is tested.

It does not meet the full platform definition in `BUILD_PROMPT.md` and `ADDENDUM_PROMPT.md`. In particular, authentication is not implemented despite one architecture description claiming it is; several screens are deliberately static or have controls that only toast; “BM25” labels describe a simpler lexical overlap score; per-agent `allowed_tools` are persisted but not applied to built-in tools; provider and MCP runtime coverage is narrow; full run recovery, process isolation, performance benchmarks, broad dashboard-wide E2E, most connectors, versioning, updater, and extension work are absent.

The strongest security controls are the loopback bind and Host allow-list, risk-based policy decisions, a one-use registry grant bound to exact tool arguments, path jail checks, bounded shell invocation, and AES-GCM approval checkpoints. Material residual risks include the unauthenticated local API, exact-argument approval UI showing redacted arguments while the hash covers raw arguments, process-local session grants with a fixed session ID, incomplete redaction, lack of OS isolation for MCP child processes, missing provider DNS pinning, shared-memory reads, and shutdown/recovery behavior outside approval continuations.

Verification on this host (Node `v22.22.2`, npm `10.9.7`): `npm test` passed **49 tests**, failed **0**, skipped **1**; `npm run build` passed; `npm run verify` passed build, integration tests, and the Darwin native secret-store test, then exited **1** because **33 tracked requirements remain open** (12 closed). `npm audit` reports **0 known vulnerabilities** after the already-present lockfile update. A local smoke run served `/` and `/api/status`, accepted a run, and completed it with the mock provider. No real LLM endpoint, browser E2E, Linux/Windows native vault, Linux sandbox, or performance benchmark was run.

## Classification by subsystem

| Subsystem | Status | Evidence and boundary |
|---|---|---|
| Local daemon and static asset server | PARTIAL | `packages/daemon/src/server.mjs` binds loopback, serves dashboard and APIs; local smoke passed. No authentication/session implementation; only host and request-origin checks. |
| SQLite baseline and migrations | PARTIAL | `migrations.mjs` has transactional, idempotent versions 1–11; tests cover clean schema, repeat run, rollback, and legacy-shaped rows. No representative copy/upgrade of a populated historical user DB or backup/restore test. |
| API surface | PARTIAL | Runs, workers/messages/blackboard, workflow CRUD/run, MCP, providers, policy, tasks, memory, approvals, export and collections exist. Many paths are unauthenticated, input validation and not-found consistency vary, collections use offset paging, and some manual endpoints do not correspond to executable side effects. |
| Dashboard navigation and read views | PARTIAL | `index.html` and `app.js` render 15 pages. No automated browser tests; client-side filters only cover the first server page. |
| Dashboard controls | PARTIAL | Provider, workflows, runs, tasks and some approvals/MCP actions call APIs. Agent/skill creation only displays a toast; connectors and updates are informational; autonomy and displayed default policy controls do not save. |
| Provider manager | PARTIAL | Profile CRUD/default/test, agent/task assignment and fake OpenAI-compatible run selection are implemented. Anthropic adapter has no fake-server contract test; no dedicated OpenAI/Ollama adapter; outbound cancellation and DNS pinning are incomplete. |
| Real model planning and worker execution | PARTIAL | `executeOrchestratedRun` uses provider JSON plans and falls back on validation failure; `AgentRuntime.run` consumes provider text/tool calls and returns model output. Mock is offline and explicitly disclaims execution. No real provider call was run. |
| Router | PARTIAL | `core.mjs:routeTask` performs deterministic exact-token overlap with a square-root length normalizer. It is not BM25 despite API/UI labels. Selected skill/tool IDs are not used to clamp runtime tools or inject skills. |
| Scheduler and worker delegation | PARTIAL | Dependency waves, max-three concurrency and shared token budget exist. Workers cannot dynamically delegate; no global cost/retry/depth system. Planning call is not passed the run cancellation signal. |
| Tool registry and policy enforcement | PARTIAL | Schemas, output validation, risk, one-use grants, exact-argument hashes, and agent tool/tier/MCP allowlists exist. Direct supervisor APIs and local authentication gaps remain. |
| Human approval and restart resume | PARTIAL | Runtime tool approvals store hash, checkpoint transcript and replay effect, then recheck policy on resume. UI shows redacted args; general crash resume is not implemented; session identity is fixed/process-local. |
| Workspace/filesystem and shell | PARTIAL | Read/list/search/write/edit are jailed; writes and shell require policy. Shell runs through macOS sandbox-exec or Linux bubblewrap. Linux has no suite; CPU/memory quotas and race-resistant filesystem operations are not demonstrated. |
| Worker messaging and blackboard | PARTIAL | Run-scoped messaging and key ACL/provenance exist. Tests cover assigned task scope and explicit grants. API-level supervisor writes intentionally bypass worker ACLs; memory search is not agent-scoped; concurrency/restart stress is absent. |
| SSE/events | PARTIAL | Events persist; replay subscribes before reading history, uses rowid cursor and de-duplicates replay/buffer IDs. Retention, backpressure and multi-client stress are absent; event histories are unbounded. |
| MCP | PARTIAL | SDK-backed stdio and Streamable HTTP clients, trust gate, grants, schema import, timeouts, fake fixtures, and shutdown exist. Servers run as the same OS user without OS sandbox; reconnect/error/collision and lifecycle tests are sparse. |
| Secrets | PARTIAL | macOS Keychain is exercised in verify; Linux/Windows adapters and VS Code adapter have mock tests only; VS Code adapter is not integrated into an extension. |
| Error handling and logging | PARTIAL | Typed error envelope and request IDs exist; generic HTTP handler logs sanitized message. MCP error text can be persisted/returned; runtime tool error text is passed back to the model; redaction patterns are incomplete. |
| Connectors | MISSING | Connector tables exist; Gmail/Calendar/Drive/GitHub/Slack OAuth workflows are absent. Dashboard explicitly says disconnected. |
| Agent/skill catalog scale and lifecycle | MISSING | Five starter agents and five skills; create controls do not persist definitions. No immutable version/rollback/forge/janitor workflow. |
| Browser/desktop automation | PARTIAL | Playwright browser/search/source tools are implemented and controlled-site tested; desktop interaction is missing. Broader security and dashboard E2E remain. |
| Observability/evaluation | PARTIAL | Run events, audit table and token counters exist. No operational metrics pipeline, routing golden set/benchmark, latency/error rollups, or quality evaluation suite. |
| Updater, extension, packaging | MISSING | Update UI is static; no signed updater, extension package, or release/rollback pipeline. |
| Performance claims | UNVERIFIED | No seed/benchmark harness for 100+ agents, 200+ skills, 20k runs, latency or frontend rendering. |
| Documentation consistency | PARTIAL | README, backlog, limits, architecture and older audit have contradictions and stale status counts; this report identifies the main ones. |
| Build and dependency health | PARTIAL | Build is syntax checking, not compilation/type checking. Current locked tree audits clean; SDK transitive tree is broad and Node SQLite emits experimental warning. |

## Findings requiring implementation

Each item gives source and function, observed behavior, expected behavior, deficiency/security impact, dependencies, recommendation, acceptance criteria, and tests.

### P0-1 — API has no authentication or session isolation

- **Source/function:** `packages/daemon/src/server.mjs:255` `currentSessionId`; `handle` at `:263`; collection/API handlers at `:268–419`; `packages/dashboard/public/app.js:17–31`.
- **Status:** PARTIAL.
- **Observed:** The service binds to `127.0.0.1`, rejects Host values outside `127.0.0.1:<port>` and `localhost:<port>`, and rejects some cross-origin mutations when an `Origin` header is present. It does not inspect cookies or authorization credentials. `currentSessionId()` always returns `local-loopback`. `/api/status`, runs, data, approvals, settings and exports are available to any process that can reach the port. UI fetches do not implement a token/CSRF exchange.
- **Expected:** Explicit local identity/session protection and per-session authorization for sensitive reads and mutations, or clear, narrowly scoped local-only semantics with defenses against browser-origin abuse.
- **Deficiency/security implication:** Any local process and a browser-origin path that can reach the loopback service can read or modify workbench state. “Session” and “authentication” claims are false; session approval grants are not user-isolated.
- **Dependencies:** API middleware, bootstrap/session persistence, UI fetch wrapper, CSRF design.
- **Recommended solution:** Define the local threat model, add a random bootstrap secret/session cookie with expiry and rotation, validate CSRF on all mutations, bind session identity to approval grants, and cover origin/DNS-rebinding cases. Avoid forwarding the service beyond loopback until this is complete.
- **Acceptance/tests:** Anonymous API requests fail except explicitly public health; same-origin authenticated calls work; missing/expired cookie, CSRF, hostile Origin/Host and concurrent sessions are tested; approval decisions cannot cross sessions.

### P0-2 — Per-agent tool allowlists were stored but not enforced (addressed in Phase 3; remaining limits)

- **Source/function:** `packages/daemon/src/runtime.mjs:103–114, 165–185`; `packages/daemon/src/tool-registry.mjs:60–62`; `packages/daemon/src/server.mjs:65`.
- **Status:** PARTIAL.
- **Observed:** Phase 3 parses persisted profile allowlists and filters tool schemas and dispatch by allowed tool, MCP server and permission tier; skill content is also clamped to assigned profile skills. Checks are covered by runtime/integration tests. Supervisor HTTP APIs remain a separate authority path and local authentication is still absent.
- **Expected:** Agent capability grants must restrict both tools presented to a model and runtime dispatch, with permission checks independent of model instructions.
- **Deficiency/security implication:** Persisted allowlists are misleading and least privilege is not enforced. A low-tier agent can be offered write/exec tools; policy still prompts/denies but does not enforce agent-specific grants.
- **Dependencies:** Agent schema normalization, tool registry scope, migrations for catalog defaults.
- **Recommended solution:** Keep source/target/requested delegation intersections and repeat a full tool×agent×MCP grant matrix; derive API actor identity from authenticated session once local identity lands.
- **Acceptance/tests:** Existing integration covers delegated capability restriction; add exhaustive profile matrix and forged API actor tests.

### P0-3 — Approval screen does not show the exact hashed arguments

- **Source/function:** `packages/daemon/src/runtime.mjs:204–230`; `server.mjs:211–224, 358–376`; `core.mjs:8–13, 78`; `app.js:496–501`.
- **Status:** PARTIAL.
- **Observed:** Runtime calculates SHA-256 on raw `call.arguments`, stores redacted JSON in `approvals.args_json`, and UI shows that stored redacted JSON while approval carries the hash. The backend requires matching `args_hash` and a one-use registry grant, so execution is bound to raw arguments, but the reviewer cannot inspect fields removed by redaction. A separate `/api/approvals` UI action creates a generic approval record, not a runnable tool call.
- **Expected:** The reviewer sees a safe but complete representation of the effective action; any intentionally concealed fields are explicitly identified and do not make the decision misleading.
- **Deficiency/security implication:** Exact hash integrity does not guarantee informed consent when redacted values are material. Manual “Request approval” can create a record that looks executable when it has no continuation.
- **Dependencies:** Approval view model, secure redaction policy, action diff renderer.
- **Recommended solution:** Persist structured redacted preview plus original hash; show fields concealed and before/after diff for file edits; separate demonstration/manual policy grants from runtime continuation approvals.
- **Acceptance/tests:** UI preview corresponds to exact arguments/hash; concealed fields cannot alter side effects unnoticed; changed args fail; manual approval is visibly non-executable or removed.

### P0-4 — MCP child processes are not OS-isolated

- **Source/function:** `packages/daemon/src/connectors/mcp-manager.mjs:53–64, 65–85`.
- **Status:** PARTIAL.
- **Observed:** Stdio MCP launches configured command through the SDK with selected env variables, configured cwd, a connection timeout and transport close on stop/shutdown. No OS sandbox, resource quota, executable allow-list, privilege drop, process-tree supervision guarantee, or runtime egress boundary is set by ORCA. A trusted server executes as the daemon’s OS user.
- **Expected:** Trust is explicit and scoped; a compromised server must not inherit unrestricted workspace, network or host privileges, and terminate cleanly with the daemon.
- **Deficiency/security implication:** Trusting an MCP server grants arbitrary same-user code execution; a child can access other user-readable files/network and can outlive/ignore ordinary close semantics.
- **Dependencies:** Cross-platform process runner, sandbox capability detection, resource policy, server lifecycle state machine.
- **Recommended solution:** Document trust as arbitrary local code execution now; add per-server OS sandbox policy, process group/job-object termination, resource limits and health recovery; distinguish HTTP MCP network targets from stdio.
- **Acceptance/tests:** Fake process cannot read outside granted workspace or reach network under restricted mode; timeout, crash, orphan descendant, cancellation and daemon shutdown all terminate the process tree; unsupported sandbox reports a clear non-start state.

### P0-5 — Sensitive data can survive redaction in persisted or exported content

- **Source/function:** `packages/daemon/src/core.mjs:7–14`; `runtime.mjs:149, 194–196, 252–261`; `mcp-manager.mjs:68, 78–79`; `server.mjs:260, 418, 425`.
- **Status:** PARTIAL.
- **Observed:** Redaction masks a small set of token patterns, email addresses, and object keys containing password/token/secret/authorization/api-key. It does not detect arbitrary credentials, private keys, cloud tokens, phone/address/PII, or secrets in innocuous field names. Logs generally omit stack/cause; MCP last_error stores message text and is returned by server list; tool errors are given to the model. Export redacts its first 250 rows only.
- **Expected:** Structured, context-aware secret/PII handling, with no sensitive raw provider/MCP/tool content in logs, export, error messages or durable context beyond intended runtime use.
- **Deficiency/security implication:** Prompt/tool outputs and MCP errors can contain credentials or private data that the current patterns do not catch; export omits data after 250 rows and is not a complete backup.
- **Dependencies:** Shared redaction, error taxonomy, retention/export policy, integration tests.
- **Recommended solution:** Keep provider wire errors typed and never persist remote free-form errors; apply schema-aware redaction before each persistence/export boundary; provide paginated export with explicit completeness and allowlisted data.
- **Acceptance/tests:** Synthetic secrets/PII in logs, provider responses, MCP stderr/tool output, arguments, errors and exports are absent; export completeness is explicit; test failure messages do not leak.

### P0-6 — Crash recovery covers approvals, not arbitrary in-flight runs

- **Source/function:** `server.mjs:88–92, 101–184, 187–242, 428–432`; `checkpoint-store.mjs`.
- **Status:** PARTIAL.
- **Observed:** Approval continuations persist encrypted state and resume after restart. Startup separately schedules approvals and some parent runs in `planning`/`waiting_for_approval` without checkpointed children. Queued/running children do not have general execution checkpoints. A daemon crash during planning/provider wait, between child insert and result persistence, or while multiple children run can leave stale `running` rows or cause duplicate child work on parent recovery. Shutdown closes HTTP/server and database but does not first abort all background run controllers.
- **Expected:** Deterministic recovery/terminal state for all runs and workers; idempotent side effects; shutdown drains or cancels and persists checkpoint before DB close.
- **Deficiency/security implication:** Lost or duplicated work, ambiguous results, and worker operations racing a closed DB; cancellation/recovery can misrepresent whether side effects happened.
- **Dependencies:** Durable run state machine, idempotency keys, scheduler checkpoints, graceful shutdown.
- **Recommended solution:** Persist parent/child scheduler cursor and state transitions transactionally, checkpoint provider/tool boundaries, reconcile stale active statuses at startup, abort/drain controllers before DB close.
- **Acceptance/tests:** Inject process death at each state boundary; restart yields exactly one child/effect and terminal/continuable run state; SIGTERM with active provider, shell and approval runs leaves no unhandled rejection/orphan process.

### P0-7 — Filesystem checks have TOCTOU and overwrite hazards

- **Source/function:** `runtime.mjs:41–65, 336–357`.
- **Status:** PARTIAL.
- **Observed:** Paths are resolved and canonicalized with `realpath` before reads/writes. For a missing target, the parent is checked, but the actual write is later opened by path with `flag:'w'`; a concurrent symlink/path replacement can race the check. `fs.write` replaces an existing file after approval; replay capture stores prior text but the approval UI has no rendered diff. File permissions and atomic replace behavior are not specified.
- **Expected:** Path jail holds at the actual open/write, overwrite review is explicit, and file content is atomically replaced with bounded permissions.
- **Deficiency/security implication:** Same-user concurrent changes can exploit path check/use gaps or be overwritten; approval may not communicate destructive overwrite.
- **Dependencies:** Platform-safe open APIs, workspace lock/version metadata, approval diff model.
- **Recommended solution:** Use directory-handle-relative no-follow operations where supported, verify inode/identity, create temp + atomic rename, check expected before-image at commit, and render a diff.
- **Acceptance/tests:** Symlink swap race fixtures; preexisting file is shown as overwrite; changed file after approval refuses; crash during replace is atomic; cross-platform tests.

### P1-1 — Provider adapters are uneven and cancellation is only partial

- **Source/function:** `llm.mjs:9–26, 28–63, 71–87`; `server.mjs:69–75, 101–112`; `runtime.mjs:143–150`.
- **Status:** PARTIAL.
- **Observed:** OpenAI-compatible local fake server tests cover request, tools, usage and timeout; provider profile selection reaches planning and worker calls. Anthropic is implemented but not fixture-tested. No dedicated OpenAI or native Ollama adapter exists. `fetch` has request timeouts/signals, but planner call at server line 108 does not pass the run signal. URL DNS lookup rejects currently private answers but `fetch` resolves again, permitting DNS rebinding. OpenAI-compatible JSON parse/tool-call parse errors can escape as generic failures.
- **Expected:** Provider-neutral contract tested across adapters with cancellation and bounded/sanitized failure behavior, safe endpoint resolution pinned to connection, accurate selected provider/model telemetry.
- **Deficiency/security implication:** A cancellation may leave planning request active; configured URL can resolve differently between validation and call; protocol differences can break real Anthropic/provider calls.
- **Dependencies:** Provider interface, transport/dispatcher, fake fixtures, metrics.
- **Recommended solution:** Inject a pinned safe dispatcher or revalidate connection addresses; pass signal through planner; add Anthropic fake and API contract suite; define dedicated provider capabilities only where needed.
- **Acceptance/tests:** Fake server per provider validates tools, errors, usage, cancellation, timeout, malformed content, secret redaction, model/provider tracking; DNS rebinding fixture cannot reach private target.

### P1-2 — Router labels and runtime capability selection diverge

- **Source/function:** `core.mjs:65–76`; `runtime.mjs:167–185`; `server.mjs:268–270`; `app.js:430–446, 475`.
- **Status:** PARTIAL.
- **Observed:** Router score counts exact-token overlap divided by square root of catalog token count; no document frequency or inverse document frequency. API and UI call it `bm25`. It returns skill/tool IDs, but runtime sends every executable registry tool (filtered only by agent metadata) and does not inject selected skill bodies. Router tests are one narrow selection test; no golden set or measured precision/latency.
- **Expected:** Labels accurately describe the algorithm; selected skills/tools influence prompt/runtime and are clamped to active permissions; routing quality is measured.
- **Deficiency/security implication:** Users believe a capability selection or BM25 evaluation exists when it does not; unused allowlists weaken least privilege.
- **Dependencies:** Catalog model, agent tool policy, skill loader, router evaluation corpus.
- **Recommended solution:** Rename backend to lexical overlap unless BM25 is implemented; wire validated selected skill contents/tool IDs to runtime; benchmark on a versioned golden dataset.
- **Acceptance/tests:** Test selected tool/skill set reaches model exactly; inactive/forbidden capability excluded; dataset reports precision/recall and latency with thresholds.

### P1-3 — Dashboard pages are not uniformly functional or tested

- **Source/function:** `packages/dashboard/public/index.html:14–33`; `app.js:330–465, 467–490, 495–561, 673–745`.
- **Status:** PARTIAL.
- **Observed:** Core canvas, workflow, task, provider and run interactions call APIs. Agent/skill “Create” buttons only toast; Connector buttons open static explanatory dialog; Updates is static; Lifecycle approve/reject only updates proposal status; autonomy selector and default policy badges have no save handler. Generic search/filter only filters loaded rows; several lists use first 100. No browser automation covers the UI.
- **Expected:** Every control either performs a real persisted action or is visibly non-interactive/disabled; state is loaded from backend; keyboard/a11y and route-specific workflows are tested.
- **Deficiency/security implication:** UI affordances imply implementation that does not exist and can mislead operators about approval/lifecycle state.
- **Dependencies:** Backend endpoints, browser test harness, semantic/accessibility pass.
- **Recommended solution:** Create per-control API mapping, remove fake affordances or show explicit unavailable state, persist settings, add Playwright/browser E2E for every page workflow.
- **Acceptance/tests:** Automated UI scenario verifies each active control’s persisted effect and errors; static cards are asserted as non-actionable; keyboard-only navigation and accessibility checks pass.

### P1-4 — Shared state boundaries need broader authorization tests

- **Source/function:** `runtime.mjs:380–429, 431–439`; `server.mjs:286–291, 388`.
- **Status:** PARTIAL.
- **Observed:** Worker inbox and board scope use the parent run ID and worker agent ID; assigned task key prefix and per-key ACLs gate worker reads/writes. Tests cover one cross-scope and grant scenario. `memory.search` searches all memory scopes and has no agent/session filter. Supervisor HTTP blackboard/message/subtask APIs accept client-supplied author/from/to IDs and do not constrain them to actual active run participants.
- **Expected:** Worker context and identities are server-assigned, scope is durable and consistently enforced across all state systems; human supervisor mutations are separately authorized/audited.
- **Deficiency/security implication:** Single-user local app can expose unrelated workspace/private notes across agents; APIs can forge attribution or write state for arbitrary run IDs/agent identities.
- **Dependencies:** Session/auth, state service layer, run participant table.
- **Recommended solution:** Derive actor from authenticated server scope; validate run existence and membership on every mutation; scope memory retrieval; preserve supervisor override as explicit audited capability.
- **Acceptance/tests:** Cross-run, cross-agent, inactive-agent and forged actor tests; memory private/workspace isolation; concurrent workers cannot read/write unauthorized entries.

### P1-5 — SSE replay correctness is plausible but operational durability is incomplete

- **Source/function:** `server.mjs:83–85, 280–283`; `app.js:145–147, 578–628`.
- **Status:** PARTIAL.
- **Observed:** Subscriber is registered before DB replay; live events buffer during replay; replay is ordered by SQLite rowid after cursor and buffered duplicates are filtered by ID. Tests cover reconnect after a cursor. There is no retention/compaction, client backpressure, disconnect stress, or bounded replay query. `events` endpoint returns earliest 500 rather than a cursor/page.
- **Expected:** At-least-once stream with documented de-duplication and bounded retained history, resumable pages, slow-client policy and no unbounded memory growth.
- **Deficiency/security implication:** A long replay buffers all live events per client; slow connections can grow memory/queued bytes; DB grows forever.
- **Dependencies:** Event retention, cursor pagination, response write backpressure.
- **Recommended solution:** Add bounded event retention with durable sequence, pagination, `res.write` drain handling and limits on client buffer; retain idempotent client handling.
- **Acceptance/tests:** Race/stress suite with concurrent emit/reconnect, disconnect, slow reader, process restart and retention; no missing IDs, duplicate effects or unbounded buffers.

### P2-1 — SQLite migration evidence does not prove historical user upgrade safety

- **Source/function:** `packages/daemon/src/migrations.mjs:1–325`; `test/migrations.test.mjs:10–76`; server migration invocation `server.mjs:22–24`.
- **Status:** PARTIAL.
- **Observed:** Each numbered migration is `BEGIN IMMEDIATE`/commit/rollback and idempotent. v1 creates base tables; runner infers legacy baseline if any `agents` table exists and inserts version 1. Tests use an in-memory schema fixture and retain sample rows. They do not copy a real released/populated DB, back up it, validate foreign-key/index/data invariants, or simulate partial legacy bootstrap. Version 1 detection by `agents` alone can mark a partial schema complete and then fail a later migration.
- **Expected:** Versioned migration provenance unambiguous; populated DB upgrades are transactional and recoverable; partial schema is diagnosed without falsely marking v1.
- **Deficiency/security implication:** A partial or unusual legacy DB may be treated as complete and fail startup; no supported rollback/backup story.
- **Dependencies:** Explicit legacy schema fingerprint, migration fixture DBs, startup recovery.
- **Recommended solution:** Detect full set of expected baseline tables/columns before marking v1; reject/repair partial schema explicitly; test snapshots from each supported version; take a verified backup before migration.
- **Acceptance/tests:** Real fixture DB per historical schema version with representative provider/run/approval/tool data; migration twice; row and FK checks; injected failure leaves prior DB readable and backups restorable.

### P2-2 — Test coverage is broad by unit count, narrow by product acceptance

- **Source/function:** `packages/daemon/test/*.test.mjs`; `scripts/verify.mjs:1–29`.
- **Status:** PARTIAL.
- **Observed:** 50 Node tests include runtime/policy, registry, migrations, fake OpenAI-compatible/MCP, HTTP orchestration and approval restart. No dashboard browser, provider Anthropic, external connector, end-to-end artifact workflow, Linux sandbox, real Windows/Linux vault, scale, performance or full crash matrix tests. `verify` runs build/test/native vault plus a TODO checkbox gate; it does not itself run `npm audit`, browser/security/performance/connector suites.
- **Expected:** Every claimed control/critical boundary has an executable acceptance test; environmental prerequisites are explicit skips.
- **Deficiency/security implication:** Passing suite does not establish cross-platform or browser product readiness; npm verify can fail due tracked backlog even while test suites pass.
- **Dependencies:** Test infrastructure, fake provider/service fixtures, supported platform CI.
- **Recommended solution:** Add targeted suites with real status mapping and a browser fixture; separate implemented-check gates from project-completeness gate.
- **Acceptance/tests:** Coverage matrix maps each feature to an executed test; verify output lists PASS/FAIL/SKIP by suite and failure injection proves nonzero.

### P2-3 — Performance and reliability claims have no measurements

- **Source/function:** `docs/IMPLEMENTATION_TODO.md:56–57`; `docs/REPOSITORY_AUDIT.md:46–47`; `server.mjs:261, 307–315`.
- **Status:** UNVERIFIED.
- **Observed:** Tables and route outputs are capped at 250 in list APIs; dashboard loads up to default 100, canvas fetches 15 parent runs and up to 500 events per run. No 20k-run seed, p95 queries, first-paint data, throughput, memory, long run duration, or worker concurrency benchmark exists.
- **Expected:** Claims such as <50ms p95 and <1s first paint are measured against reproducible fixtures and stated hardware/runtime.
- **Deficiency/security implication:** Users may extrapolate prototype bounds to large catalogs; unbounded stored events/checkpoints and per-run N+1 reads may degrade or exhaust disk/memory.
- **Dependencies:** Seed generator, query/index review, browser benchmark.
- **Recommended solution:** Add repeatable scale fixture with latency distributions and data retention metrics before publishing numerical targets.
- **Acceptance/tests:** Documented 150 agents/400 skills/80 tools/20k runs fixture, p50/p95, memory/DB size and browser paint, with controlled CI threshold.

### P2-4 — Runtime version and installation claims need correction

- **Source/function:** `package.json`; `packages/daemon/src/server.mjs:7, 22`; `scripts/verify.mjs`.
- **Status:** PARTIAL.
- **Observed:** Package requires Node >=22 and depends on `@modelcontextprotocol/sdk`; clean checkout needs `npm ci`/installed dependencies before daemon startup. Node 22.22.2 prints an experimental `node:sqlite` warning. `build` uses `node --check` on selected files, so it is syntax validation only.
- **Expected:** Document dependency installation and supported Node matrix; build/check terminology accurately represents syntax-only validation, and SQLite compatibility is monitored.
- **Deficiency/security implication:** “No npm packages needed” is misleading; users may fail clean install. Experimental built-in API can change across Node releases.
- **Dependencies:** Node support policy, install/package scripts, CI matrix.
- **Recommended solution:** Clarify `npm ci`; run a clean-install matrix on supported Node LTS versions; rename build stage or add actual type/lint/package validation.
- **Acceptance/tests:** Clean clone `npm ci && npm run build && npm test`; supported Node matrix; no undocumented experimental runtime assumptions.

## README, docs and backlog consistency

- `README.md` says no npm packages are needed, but `package.json` requires the MCP SDK at runtime; a clean checkout without install cannot import `mcp-manager.mjs`.
- `README.md` Architecture calls the server authentication/session/CSRF protected; `server.mjs` does not implement authentication or cookie/session checks, and `currentSessionId()` is constant. Older `docs/ARCHITECTURE.md` also describes token exchange and says only mock/no tools execute; both are contradicted by current code and are replaced by the current architecture report.
- README and `server.mjs`/`core.mjs`/dashboard call the router “BM25”; source is lexical token-overlap normalization without BM25 document-frequency term weighting.
- `README.md` refers to a “full 50-area” audit; current `docs/REPOSITORY_AUDIT.md` contains 51 numbered areas, while `IMPLEMENTATION_TODO.md` also says 51.
- `docs/REPOSITORY_AUDIT.md` and `KNOWN_LIMITS.md` have historical details that require synchronization; this Phase 3 update records current collaboration behavior. `npm run verify` continues to report open backlog rows as failures by design.
- Backlog text is directionally useful but includes contradictory chronology/status prose and an unchecked row for test harness despite substantial tests. A checkbox means the full acceptance criteria are not complete, not that no code exists.

## API and dashboard inventory

The handler inventory below comes from `packages/daemon/src/server.mjs:263–419`; the browser actions come from `packages/dashboard/public/app.js` and nav in `index.html`.

| API route family | Implemented behavior | Dashboard interaction/status |
|---|---|---|
| `GET /api/status`, `/overview` | Health/provider label and aggregate counts/activity | Overview renders summary; some health labels are hard-coded rather than derived. |
| `GET/POST /api/runs`, `GET /api/runs/:id`, `POST /api/runs/:id/cancel` | List/create/read/cancel orchestrated runs | Runs list search/inspect/stop; search is local over returned page. |
| `GET /api/runs/:id/stream`, `/events`, `/agents`, `/messages`, `/blackboard`, `/subtasks`, `/checkpoint`; `POST` messages/blackboard/subtasks | Timeline replay, worker state and collaboration API | Inspector shows trace, blackboard/history/ACL and checkpoint status. Some supervisor routes accept caller-supplied actor fields. |
| `GET/POST /api/workflows`, `GET/PUT/DELETE /api/workflows/:id`, `POST /api/workflows/:id/run` | Workflow validation, persistence, execution | Canvas create/edit/save/run/delete controls call these APIs; HTTP integration covers a workflow. |
| `GET /api/canvas`, `PUT /api/agents/:id/model` | Canvas data and provider assignment | Canvas agent provider selectors and live SSE refresh. |
| `GET/POST /api/mcp/servers`, `GET/PUT/DELETE /api/mcp/servers/:id`, `POST .../connect|disconnect|test` | MCP server config/trust/lifecycle | Tools page can add stdio, trust/connect, disconnect and remove; no HTTP transport wizard/edit UI. |
| `GET /api/agents|skills|tools|tasks|approvals|proposals|audit|memories` | Bounded collection reads | Pages display/search local loaded items; no backend cursor/filter. |
| `GET /api/runs/:id/checkpoint` | Exposes checkpoint metadata (not secret payload) | Inspector status display. |
| `POST /api/route`, `POST /api/chat` | Route preview and synchronous agent chat path | Router preview works; no main chat page uses `/api/chat`. |
| `POST /api/approvals`, `POST /api/approvals/:id` | Generic approval record and status/scope update with args hash | “Request approval” creates a review record not tied to a runtime continuation; runtime approvals are separately created by tool loop. |
| `POST /api/tasks`, `POST /api/tasks/:id` | Create/change task state | Task board create and state selector work; owner list in UI is hard-coded. |
| `POST /api/proposals/:id` | Set pending proposal status approved/rejected/snoozed | Lifecycle page exposes approve/reject only; status change does not apply a library edit. |
| `POST /api/memories` | Add workspace/private-tagged note | Memory add/search works on loaded page; search is client-only and no edit/delete. |
| `GET /api/settings`, `GET/PUT /api/policy`, provider profile CRUD/test/default, `PUT /api/settings/:key` | Settings and provider/policy persistence | Provider controls work; autonomy selector and displayed tier controls have no save handlers. |
| `GET /api/export` | Redacted first 250 rows per selected table | Audit page downloads JSON; not a complete paginated backup. |

No dashboard page has browser E2E evidence. Navigation/read rendering can be traced in source, but functional status above is based on event handlers and backend endpoints, not visual presence alone.

## Runtime and command results

| Command/check | Result | Notes |
|---|---|---|
| `node --version` | PASS: v22.22.2 | Node prints experimental SQLite warning during daemon/tests. |
| `npm --version` | PASS: 10.9.7 | Host version only. |
| `npm test` (serial) | PASS: 49 pass, 0 fail, 1 skip | Native vault test skips by default; verify separately enables it. |
| `npm run build` | PASS | `node --check`; not a bundle/typecheck. |
| `npm run verify` (serial) | FAIL by design | Build and tests pass, Darwin keychain smoke passes, implementation gate fails: 33 open, 12 closed. |
| `npm audit --json` | PASS: 0 vulnerabilities | 96 production dependency records, 95 unique packages; no dev dependencies. |
| Local daemon smoke | PASS | Port 4179/temp dir: `/` 200 HTML, `/api/status` 200, POST run 202, run completed with mock text. |
| Real provider/browser/other OS tests | UNVERIFIED / NOT RUN | No credentials/live provider; no external-site or full dashboard browser run; Linux/Windows host not available. Controlled local browser fixtures are tested. |

## Ordered implementation work

See [`IMPLEMENTATION_ROADMAP.md`](./IMPLEMENTATION_ROADMAP.md). First close local identity and allowlist controls, migration/recovery and shutdown correctness, sensitive-data review, MCP process isolation, and provider cancellation/endpoint pinning; then complete provider contracts and orchestration; then router/catalog/dashboard; then connectors/browser/desktop; finally lifecycle, metrics, packaging and distribution.

## Related reports

- [`ARCHITECTURE.md`](./ARCHITECTURE.md)
- [`DEPENDENCY_MAP.md`](./DEPENDENCY_MAP.md)
- [`SECURITY_AUDIT.md`](./SECURITY_AUDIT.md)
- [`TEST_COVERAGE_AUDIT.md`](./TEST_COVERAGE_AUDIT.md)
- [`IMPLEMENTATION_ROADMAP.md`](./IMPLEMENTATION_ROADMAP.md)

## Phase 4 and Phase 5 re-audit (2026-12-30)

The earlier audit rows above describe the pre-Phase-4/5 state and are superseded where they conflict with this section. Phase 4 now has a deterministic/BM25 local intelligence layer, truthful executable capability inventory, reviewed agent/skill lifecycle, scoped memory retrieval, model-versioned embedding storage for Ollama/OpenAI-compatible providers, and golden-set evaluation. Phase 5 now has persistent DAG tasks, state histories, node/run budgets and timeout wiring, exact action/context approvals, deterministic task verification, artifacts API, recovery blocking, and workflow dashboard controls.

These phases are not fully complete in every requested area. Optional local-model classification, broader embedding providers, team ACLs, skill scripts, full JSON Schema validation, dynamic loop exit criteria, compensation, configurable concurrency/workflow deadline, cumulative retry accounting, generic in-flight worker continuation, and generated binary document/image files remain open. Exact details, file/function references, security implications, acceptance criteria and tests are in [INTELLIGENCE.md](./INTELLIGENCE.md) and [WORKFLOWS.md](./WORKFLOWS.md).

## Latest verification snapshot (2026-12-30)

On this host (`node v22.22.2`, npm `10.9.7`), `npm test` passed **78/78 runnable tests**, with **2 skipped** (optional external-site test is separately enabled and passed; native vault test is exercised by verify). `npm run build` passed. `npm audit` found **0 vulnerabilities**. `npm run verify` passed build, the full test suite and native Darwin vault test, then exited 1 because **38 tracked implementation requirements remain open and 20 are closed**. The gate remains unchanged. The live IANA browser test passed with `ORCA_EXTERNAL_TESTS=1`; dashboard E2E passed with local fixture and fake model provider. Performance benchmarks and other OS native-vault tests were not run.

## Phase 6 closure and verification

**Phase 6 status: COMPLETE.** All mandatory browser, web research, source provenance, dashboard E2E, approval, hostile-page, resolver-rebinding and recovery requirements have implementation and test evidence. Requirement-level locations/results/limitations are recorded in [`RESEARCH.md`](./RESEARCH.md).

| Requirement ID | Status | Implementation | Test/evidence | Limitation |
|---|---|---|---|---|
| PH6-01 external research and persisted attribution | COMPLETE | `browser-automation.mjs:fetchPublic/readSource`; `server.mjs:storeResearchSource/listResearchSources`; migration 19 | Browser fixture and dashboard persisted-source E2E; live IANA test passed with opt-in env | Citation excerpt presence does not prove semantic support. |
| PH6-02 dashboard E2E | COMPLETE | Dashboard run/approval pages and browser agent registration | `browser-dashboard.integration.test.mjs` verifies navigation, extraction, tool calls, source persistence, approval and target error | Fake model and controlled local site. |
| PH6-03 popup/crash/cancel recovery | COMPLETE | `BrowserAutomation.session/start/navigate/close` | `browser-automation.test.mjs` closes unexpected popup; cancellation and browser relaunch pass | Cookies, tab state and page state are not restored after Chromium crash. |
| PH6-04 resolver rebinding and exact approval | COMPLETE | `resolvePublicHost`, proxy pinning, `formContext/submit`, ToolRegistry exact-args/tool-identity grants | Resolver target changes, stale form context, argument/tool identity mismatch, and dashboard submit approval tests pass | Named private-host override exists for test/development only. |
| PH6-05 hostile page containment | COMPLETE | `wrapUntrusted`, URL/proxy policy, download checks, browser tool allowlists | Prompt-injection text remains wrapped; exfil request is blocked; malicious download rejected; form remains unsubmitted until approval | Not a general public-site penetration test; stored source text is still local user data. |
| PH6-06 source-backed completion | COMPLETE | `readSource`, `verifyTaskResult` | Valid excerpt passes; fabricated excerpt/source ID fails; dashboard source row is persisted | Semantic entailment remains outside the deterministic verifier. |

Desktop automation remains an optional, unimplemented adapter. Its absence does not block Phase 6; no hidden screen capture or desktop process runs.
