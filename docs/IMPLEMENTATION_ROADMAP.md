# ORCA Implementation Roadmap

Audit date: 2026-12-30. Tasks are ordered by the requested priorities. Existing subsystems remain PARTIAL until the stated acceptance criteria pass.

## P0 — Security and core reliability

1. **Finish local identity and session isolation.** `server.mjs` now has bootstrap password authentication, expiring HttpOnly sessions, CSRF checks and loopback/Host validation. Persisted records are still shared across authenticated local sessions and the dashboard has no user/principal ACL model. Acceptance: independent principals cannot access each other's runs, messages, approvals or blackboard. Tests: multi-principal API and browser isolation matrix.
2. **Finish durable run lifecycle recovery.** Encrypted approval checkpoints resume exact approved calls, while generic planner/worker calls do not. Persist lifecycle checkpoints, idempotency keys and startup reconciliation; abort and drain workers on shutdown. Acceptance: injected crash at each boundary produces a recoverable or terminal run without duplicate side effects. Tests: process-kill/restart around planning, worker, approval, tool execution and shutdown.
3. **Harden filesystem operations and approval previews.** Recheck file identity/content at commit, use atomic safe replacement, and show the effective diff in approval UI. Acceptance: races and symlink swaps fail closed; displayed diff matches the resulting write. Tests: concurrent replacement, symlink race, cancellation and replay.
4. **Complete secret/error leak coverage and MCP process supervision.** Keep public diagnostics fixed and redacted; sandbox trusted MCP processes and terminate descendants. Acceptance: secret corpus is absent from persisted logs/events/exports/errors; MCP child trees stop on cancel/timeout/shutdown. Tests: leak scans, malformed tool schemas, forked/hanging MCP fixture and OS matrix.
5. **Validate populated migration history.** Migrations v1–v16 are transactional and tested for clean install/inline upgrade; production historical snapshots and restore drills are absent. Acceptance: representative populated DB fixtures preserve every row/reference and rollback safely. Tests: supported-version fixture matrix and interrupted migration.

## P1 — LLM providers and orchestration

6. **Complete provider cancellation/retry parity.** Mock, Anthropic, OpenAI-compatible and native Ollama adapters exist, but live provider behavior and full in-flight cancellation/error parity remain unverified. Pass cancellation through planning and all adapters; constrain redirects/DNS re-resolution. Acceptance: chosen provider is observed on planner/worker requests; cancellation stops each stage. Tests: provider-family fake servers, redirect/DNS rebinding, timeout and malformed responses.
7. **Add independent review and correction rounds.** Current workers return structured claims and root synthesis explicitly remains unverified. Add evidence validators and bounded reviewer/correction policy with an audit trace. Acceptance: invalid evidence fails, reviewer can request a bounded correction, and final verification reflects only passed checks. Tests: fake artifact validators, reviewer disagreement and correction limit.
8. **Strengthen delegation and delivery under stress.** Delegation, exact-argument approval, capability intersection, depth/cycle checks, retries, cancellation, acknowledgements and CAS blackboard writes now exist. Add stress/restart coverage and decide delivery/duplicate semantics for each message type. Acceptance: concurrent workers never exceed caps, duplicate delivery is idempotent, and stale blackboard writes conflict. Tests: restart/fault and high-contention integration suite.
9. **Add truthful cost accounting.** Runtime applies cost ceilings only when provider usage includes `cost_usd`. Define model pricing provenance and fail-safe behavior. Acceptance: cost totals are attributable to provider/model and budget overflow stops execution. Tests: provider usage with/without cost, pricing changes and multi-worker concurrency.

## P2 — Routing, agents, skills and dashboard

10. **Build a measured routing pipeline and catalog.** Current routing is lexical and seeded specialist profiles are below requested large catalog targets. Add versioned agent/skill catalog and family-to-specialist selection. Acceptance: published benchmark corpus meets precision/recall and latency goals with safe fallback. Tests: golden routing set, duplicate/invalid catalog inputs and scale fixture.
11. **Complete profile and run management UI.** Dashboard now creates/edits/clones/archives/restores agent profiles and exposes history rollback. Run inspector renders persisted events, subtasks, blackboard and artifacts. Activation remains gated because no agent evaluation runner is connected; profile management and run inspector lack full browser E2E coverage. Acceptance: activation uses real passing evaluation records and every control is exercised through browser tests. Tests: browser E2E across controls and persistence.
12. **Complete browser acceptance coverage and optional desktop decision.** Playwright browser tools now execute behind scoped grants, with isolated sessions, bounded networking, source provenance and form-context-bound approval. Remaining acceptance: crash/restart, popup, cancellation, prompt-injection, DNS-rebinding and full approval-through-HTTP tests. Desktop interaction remains absent and must stay disabled unless a separately approved adapter is implemented.

## P3 — Connectors, desktop automation and external tools

13. **Implement connector foundation and supported services.** MCP stdio/Streamable HTTP exists, but OS isolation and native OAuth/API-key service connectors are incomplete. Add OAuth/PKCE, token refresh/revocation and declared per-service capabilities. Acceptance: least-privilege read and exact approval for writes, with revocation effective immediately. Tests: fake OAuth/service fixtures and secret-leak checks.
14. **Finish MCP lifecycle supervision.** Add resource limits, process-group/job-object termination, reconnect tests, collision/schema failure behavior and dashboard activity. Acceptance: no descendant survives shutdown and registry reflects server state. Tests: hang/fork/reconnect/collision fixtures.

## P4 — Lifecycle management, observability and distribution

15. **Add lifecycle manager, Skill Forge and rollback.** No evidence-backed profile/skill mutation or immutable version history exists. Acceptance: proposal approval changes real versioned records and rollback restores runtime/catalog behavior. Tests: invalid schema/permission/secret, duplicate and rollback scenarios.
16. **Add operational observability and measured performance.** Current metrics are not a benchmark suite; no performance claims are supported by measured project benchmarks. Add bounded event retention, backpressure, structured health and repeatable load benchmarks. Acceptance: documented p95/p99 and resource targets pass at declared scale. Tests: 20k-run fixture, slow SSE clients and restart/recovery soak.
17. **Package and distribute safely.** Signed updater, release packaging, extension package and remote-team service are not implemented. Acceptance: signed clean install/upgrade/rollback and multi-user isolation. Tests: tampered package, downgrade, failed update, supported OS install and ACL suite.

See [`COLLABORATION.md`](COLLABORATION.md) for the Phase 3 implementation and its limits. `npm run verify` intentionally remains red while tracked `OPEN` backlog requirements remain.

## P0 — Security and core reliability

### 1. Define and enforce local identity and session boundaries

- **Current status:** PARTIAL. Loopback bind, Host allow-list and optional Origin rejection exist; no auth/session/CSRF validation. Session ID is a constant.
- **Files:** `packages/daemon/src/server.mjs` (`currentSessionId`, `handle`), `packages/dashboard/public/app.js` (`api`), `packages/daemon/test/server.test.mjs`.
- **Work:** Add bootstrap token/session cookie, expiry/rotation/revocation and CSRF; bind session grants and approval actions to authenticated principal; validate all data routes.
- **Acceptance:** Unauthenticated API cannot read/mutate; authorized same-origin UI works; session isolation, expiration, forged Origin/Host and CSRF covered.
- **Tests:** HTTP auth matrix and browser login/session workflows.

### 2. Enforce agent capability grants and state ownership

- **Current status:** PARTIAL. `allowed_tools`/`allowed_skills` persist but built-in provider tool lists are not filtered. HTTP actor fields can be supplied by caller; memory search is not scope-limited.
- **Files:** `runtime.mjs`, `tool-registry.mjs`, `server.mjs`, `core.mjs`.
- **Work:** Fail closed on invalid allowlist; intersect routing with agent grants at provider schema and dispatch; derive message/board actors from server context; validate run membership and memory scope.
- **Acceptance:** Runtime denies every non-granted tool even when model calls it directly; cross-agent/run memory and forged actor cases deny; supervisor path explicit and audited.
- **Tests:** Table-driven tool×agent grants, forged state mutation, cross-run/state ACL tests.

### 3. Make human approval previews complete and honest

- **Current status:** PARTIAL. Runtime hash-binding/restart works, but dashboard preview is redacted and generic manual approval is not connected to an operation.
- **Files:** `runtime.mjs`, `server.mjs` approval routes, `app.js` approvals.
- **Work:** Build safe exact-action summary, label concealed fields, render write/edit diff and side effects; separate runtime tool approval from policy setting/manual record.
- **Acceptance:** Review UI conveys exact effective action; args altered after approval cannot execute; once/session/workspace grants have correctly scoped identity.
- **Tests:** Browser diff assertions, altered-args, approval replay/expiry/concurrency and UI-to-side-effect scenario.

### 4. Complete crash-safe scheduler lifecycle and graceful shutdown

- **Current status:** PARTIAL. Approval continuation is durable; ordinary planning/worker runs are not. Shutdown does not first abort/drain all active controllers.
- **Files:** `server.mjs` (`queueOrchestratedRun`, `executeOrchestratedRun`, recovery and signal handlers), `runtime.mjs`, `checkpoint-store.mjs`, migrations.
- **Work:** Durable parent/child state machine and cursor; idempotent child/effect creation; startup reconciliation; cancellation signal through planner and workers; abort/drain before DB close.
- **Acceptance:** Crash/kill at every state boundary results in recoverable or terminal run with no duplicate side effect; SIGTERM leaves no worker/MCP descendants or SQLite use after close.
- **Tests:** Child process fault injection, active provider/worker/approval/shell/MCP shutdown tests, exact-once replay.

### 5. Close filesystem TOCTOU and overwrite review gaps

- **Current status:** PARTIAL. Realpath jail and before-image replay checks exist; filesystem write is performed later by absolute path and no UI diff is rendered.
- **Files:** `runtime.mjs` (`jailedPath`, `fs.write`, `fs.edit`), `app.js` approval inspector.
- **Work:** Use safe handle-relative/no-follow operations, recheck before-image at commit, atomic replacement and safe modes; display diff.
- **Acceptance:** No symlink race escape; concurrent file edit fails closed; approved diff equals resulting write.
- **Tests:** Symlink swap/concurrent replace/cancellation/crash fixtures on supported OSes.

### 6. Harden secrets, external errors and exports

- **Current status:** PARTIAL. Mac vault exercised, mock adapter matrix and token/email regex redaction exist; MCP errors and arbitrary secrets not comprehensively covered.
- **Files:** `core.mjs`, `errors.mjs`, `secrets.mjs`, `server.mjs` export/logs, `mcp-manager.mjs`.
- **Work:** Keep public diagnostics structured and fixed; redact schema-aware fields before persistence; make exports paginated/complete and safely scoped; isolate per-invocation vault test refs.
- **Acceptance:** Credential/PII corpus never appears in logs, DB/event/export/public errors; export completeness and secret omission documented.
- **Tests:** Cross-boundary leak scan including WAL, MCP error, provider error, tool result and native vault Linux/Windows CI.

### 7. Isolate and supervise MCP processes

- **Current status:** PARTIAL. Trust and agent grants, stdio/HTTP clients and transport close exist; no OS isolation/resource limits or process-tree guarantee.
- **Files:** `connectors/mcp-manager.mjs`, `runtime.mjs`, `server.mjs`, fake MCP fixtures.
- **Work:** Add per-server execution sandbox and resource limits, process group/job object supervision, robust timeout/cancel/health/reconnect behavior, explicit unsupported-platform state.
- **Acceptance:** Trusted server cannot exceed grants; descendants terminate on stop/timeout/shutdown; server loss/restart keeps registry status truthful.
- **Tests:** Malicious fixture attempts filesystem/network access, forked descendant, hanging process, malformed schemas, collisions and reconnect.

### 8. Establish real migration compatibility and backup gate

- **Current status:** PARTIAL. Migrations v1–11 transactional and idempotent; legacy baseline is inferred by presence of `agents`, not a full fingerprint.
- **Files:** `migrations.mjs`, `server.mjs`, `migrations.test.mjs`.
- **Work:** Recognize complete historical schema shapes; fail diagnostically on partial schema; retain/verify backup and restore plan before migration.
- **Acceptance:** Every supported historical DB upgrades with all rows/indexes/FKs preserved; interrupted migration rolls back and DB reopens.
- **Tests:** Checked-in fixtures from supported versions, data/secret reference integrity, injected DDL/process interruption and restore.

## P1 — LLM providers and orchestration

### 9. Make provider contract parity explicit

- **Current status:** PARTIAL. Mock, OpenAI-compatible and Anthropic code exists; compatible fake tested, Anthropic not fixture-tested; no native Ollama/dedicated OpenAI adapter.
- **Files:** `llm.mjs`, `server.mjs` provider selection, `llm.test.mjs`, `server.test.mjs`.
- **Work:** Provider contract for tool round-trip, errors, usage, timeout/cancel, profiles and model reporting; dedicated adapters only where wire differences demand it; pass signal to planner; pin safe outbound destination and constrain redirects.
- **Acceptance:** Each supported adapter completes tool-free and tool-call fake run; configured selection is proven by observed request; cancellation terminates each stage.
- **Tests:** Anthropic/compatible/OpenAI/Ollama fixtures as supported; DNS-rebinding, redirect, malformed JSON, timeout and secret leak.

### 10. Add cost, retry and nested-delegation budgets

- **Current status:** PARTIAL. Static supervisor plan, max-three parallel workers and shared token budget work; no agent-initiated delegation, cost ceiling, retry or depth/cycle policy.
- **Files:** `server.mjs` scheduler, `runtime.mjs`, planner, migrations.
- **Work:** Model cost calculation, global step/time/token/cost budgets, bounded delegation depth/cycle detection, explicit retry classification and cancellation propagation.
- **Acceptance:** Workers can delegate only within a validated DAG and budgets; provider/tool transient retry is bounded and idempotent.
- **Tests:** Nested/cyclic plans, budget exhaustion, cancellation tree, transient/permanent failure, duplicate side effects.

### 11. Test SSE durability and resource bounds

- **Current status:** PARTIAL. Persisted cursor replay and race-safe registration logic exist; no retention/backpressure.
- **Files:** `server.mjs` event emit/stream, `app.js` EventSource, migrations.
- **Work:** Retention and cursor page protocol, slow reader handling, event storage quota, client de-duplication contract.
- **Acceptance:** Bounded disk/memory; replay after restart without gaps; duplicate event IDs do not duplicate effects.
- **Tests:** Concurrent replay boundary, slow clients, many clients, drop/reconnect, pruning and old cursor response.

### 12. Add provider observability and external integration contract tests

- **Current status:** PARTIAL. Token counters and provider test latency/error persist; normal-run latency/error history, cost and LLM call table use are incomplete.
- **Files:** `llm.mjs`, `server.mjs`, migrations, verify.
- **Work:** Persist structured call status/latency/token/model fields without prompt leakage; use `llm_calls` safely; add fake-server test contract.
- **Acceptance:** Counters reconcile to calls; errors are sanitized; no request body is exposed by default.
- **Tests:** fake provider success/fail/timeout/cancel and leak scan.

## P2 — Routing, agents, skills and dashboard

### 13. Correct route algorithm naming and wire routing results

- **Current status:** PARTIAL. Exact token overlap is branded BM25; selected skills/tool IDs do not clamp runtime capability or load skill instructions.
- **Files:** `core.mjs:routeTask`, `runtime.mjs`, `planner.mjs`, `server.mjs`, dashboard router.
- **Work:** Either implement actual BM25/family-first routing or call current algorithm lexical overlap; load versioned skills and clamp tool set; route to candidate profiles deterministically.
- **Acceptance:** Routing metadata matches executable tools/skills; inactive/forbidden IDs excluded; quality measured on golden corpus.
- **Tests:** Golden dataset with precision/recall/latency and unknown-task fallback; prompt/schema assertions.

### 14. Build a validated catalog and lifecycle editor

- **Current status:** MISSING. Five agents and five skills are seeded; UI creation only toasts; library/history tables are not workflow-backed.
- **Files:** `server.mjs`, migrations, dashboard `agents`/`skills`, `IMPLEMENTATION_TODO.md`.
- **Work:** Structured versioned catalog CRUD, schema/permission validation, immutable history/diff/rollback and provenance; seed catalog only with reviewed definitions.
- **Acceptance:** 100 distinct agents and 200 distinct skills validated; changes reversible and runtime catalog hash updates.
- **Tests:** Duplicate/malformed/permission/rollback/history and runtime activation tests.

### 15. Complete every dashboard control and accessibility behavior

- **Current status:** PARTIAL. Agent create/edit/clone/lifecycle/version rollback, skill draft creation, provider, tasks, workflow export, policy tiers, local-only mode, MCP and memory controls use daemon APIs. Agent activation, password rotation, native OAuth connector setup and updater actions remain unavailable. Accessibility and full page/action browser coverage are outstanding.
- **Files:** `packages/dashboard/public/index.html`, `app.js`, API endpoints.
- **Work:** Wire supported actions or visibly disable; add data-driven settings; expose actual results and errors; semantic labels, keyboard/focus and responsive layout.
- **Acceptance:** Every control maps to a tested persisted change or an explicit unavailable view; no fake success states.
- **Tests:** Browser E2E each page/action, error, navigation, reload persistence, keyboard/axe.

### 16. Implement robust collections and export

- **Current status:** PARTIAL. Collection and run pages request 100 rows and expose offset-based previous/next navigation; API caps reads at 250. Memory search uses the daemon search endpoint. Large-scale indexing, cursor pagination, virtualized rows, exhaustive search/filter coverage and complete exports remain open.
- **Files:** `server.mjs:261,325–326,418`; `app.js` collection and audit.
- **Work:** Stable cursor pagination, filters, bounded counts, indexes, complete export manifest/checksum.
- **Acceptance:** Large fixture pages without duplicate/omitted rows and export signals exact coverage.
- **Tests:** 20k-row paging/filter/export checks and authorization/secret redaction.

## P3 — Connectors, browser and desktop automation

### 17. OAuth/PKCE foundation and connectors

- **Current status:** MISSING. Tables are present; UI says disconnected. No token lifecycle or Gmail/Calendar/Drive/GitHub/Slack workflows.
- **Files:** new connector modules, `secrets.mjs`, migrations, server API, dashboard connectors.
- **Work:** Least-privilege OAuth state/verifier/callback, refresh/revoke, per-agent grants, read scopes first; exact-content approvals for sends/writes; taint all external content.
- **Acceptance:** Fake providers exercise state/PKCE/CSRF, refresh/revoke, read/draft/write/send and permission revoke.
- **Tests:** Fake OAuth/service server per connector plus token leak, replay/state mismatch and approval bypass tests.

### 18. Browser and desktop tools

- **Current status:** COMPLETE for Phase 6 browser and research requirements. Desktop automation is an optional separate adapter and remains unimplemented.
- **Implementation:** `packages/daemon/src/browser-automation.mjs` (`start`, `session`, `navigate`, `fetchPublic`, `readSource`, `formContext`, `submit`, `download`, `close`); `packages/daemon/src/runtime.mjs` untrusted tool-result wrapping; `packages/daemon/src/tool-registry.mjs` execution and exact-argument grant binding; `packages/daemon/src/server.mjs` browser registration and research-source persistence; `packages/dashboard/public/app.js` run and approval interactions.
- **Acceptance evidence:** Public URL navigation and extraction; source URL/domain/timestamps/text/trust persistence; redirect/network errors; popup blocking, crash relaunch and cancellation cleanup; resolver target change rejection; stale form and approval argument rejection; hostile instruction/exfil/download/form fixtures; dashboard E2E with exact submit approval. Cookies and tab/page state are not restored after browser crash.
- **Tests:** `packages/daemon/test/browser-automation.test.mjs`, `packages/daemon/test/browser-dashboard.integration.test.mjs`, `packages/daemon/test/tool-registry.test.mjs`, `packages/daemon/test/core.test.mjs`. The live IANA integration test passed with `ORCA_EXTERNAL_TESTS=1`.

## P4 — Lifecycle management, observability and distribution

### 19. Evidence-backed library forge, versioning, rollback and janitor

- **Current status:** MISSING/PARTIAL. Proposal statuses exist; approval does not mutate agent/skill library.
- **Work:** Draft/schema/permission/secret/duplicate validation, isolated eval, human approval, immutable item history and rollback; usage-based janitor protects pinned/bundled/dependent items.
- **Acceptance:** Approved proposal changes real catalog reversibly with audit evidence; rejected/snoozed does not.
- **Tests:** Invalid permission/secret/duplicate/regression, history diff, rollback hash and protected-item eligibility.

### 20. Operational metrics and evaluation

- **Current status:** PARTIAL. Run/audit events and token counters exist; no quality, latency/cost rollups, benchmark or retention service.
- **Work:** Structured calls, policy metrics, success/failure/eval datasets, queue/resource health and bounded retention.
- **Acceptance:** Metrics correlate to run IDs without prompt/secret leakage and measured targets are published with method.
- **Tests:** Synthetic metric reconciliation, storage pruning, failure reporting, router golden set and scale benchmark.

### 21. Signed updater, extension and reproducible distribution

- **Current status:** MISSING. Updates page is static; no extension manifest/package or release install path.
- **Work:** Signed manifest and trust root, staged install/downgrade controls/rollback, VS Code extension using SecretStorage, clean install and uninstall.
- **Acceptance:** Tampered/unsigned/widened/downgrade update rejected; failed update rolls back; VSIX and release artifacts reproducible.
- **Tests:** Fake signed update server, interrupted install, extension-host activation/chat/approval/workspace restrictions and OS matrix.

## Exit criteria and status reporting

A roadmap task is complete only when implementation, tests, docs, and real verification results agree. Environmental gaps must be recorded as SKIP with a reason; absent code is not a skip. Update `MASTER_TECHNICAL_AUDIT.md`, `TEST_COVERAGE_AUDIT.md`, `REPOSITORY_AUDIT.md`, `KNOWN_LIMITS.md`, `IMPLEMENTATION_TODO.md`, and `VERIFICATION_REPORT.md` whenever status changes.

## Phase 4 and Phase 5 status update

The core Phase 4 and Phase 5 items now have implementation and focused coverage. The remaining work is deliberately retained as open: Phase 4 local model classification, provider breadth and team memory ACL; Phase 5 JSON Schema enforcement, cumulative retry budgets, configurable scheduler limits/deadlines, compensation, generic task continuation, and provider-backed binary artifacts. See [`INTELLIGENCE.md`](./INTELLIGENCE.md) and [`WORKFLOWS.md`](./WORKFLOWS.md) for the exact findings and acceptance tests. Do not interpret the phase core checkboxes as complete acceptance of those listed gaps.

### Phase 6 requirement closure

| Requirement ID | Implementation location | Test location | Result | Remaining limitations |
|---|---|---|---|---|
| PH6-01 website research and source persistence | `browser-automation.mjs:fetchPublic/readSource`; `server.mjs:storeResearchSource`; migration 19 | browser unit + dashboard integration + opt-in live IANA | PASS | Excerpts do not establish semantic entailment. |
| PH6-02 browser dashboard E2E | Dashboard run/approval UI and daemon tool registration | `browser-dashboard.integration.test.mjs` | PASS | Uses controlled fixture/fake provider. |
| PH6-03 popup, crash, timeout, cancellation | Browser session lifecycle and network proxy | `browser-automation.test.mjs` | PASS | Fresh session after crash; no cookie/tab restoration. |
| PH6-04 resolver rebinding and approval binding | `resolvePublicHost`, `formContext`, `submit`, ToolRegistry | browser unit, ToolRegistry and dashboard E2E | PASS | Private-host override is test/development only. |
| PH6-05 hostile-page containment | Runtime untrusted wrapper, browser allowlist and proxy/download policy | browser unit, dashboard E2E, core trust-boundary test | PASS | Fixture coverage is not a public-site penetration test. |
| PH6-06 source-backed completion | `readSource`, `verifyTaskResult` | browser unit and dashboard E2E | PASS | Semantic claim support remains a limitation. |


## Phase 7 dashboard status

| Requirement | Implementation location | Test location | Result | Remaining limitations |
|---|---|---|---|---|
| PH7-01 dashboard authentication, CSRF, Host and CSP | `server.mjs` auth/session/request boundary; `dashboard/public/app.js` login | `dashboard-auth.test.mjs`, `dashboard-operations.integration.test.mjs`, `server.test.mjs` | PARTIAL | Auth required for APIs; local authenticated sessions still share records; no WebSocket endpoint exists. |
| PH7-02 real overview health and events | `server.mjs:/api/overview`; `dashboard/public/app.js:overview` | Dashboard API/E2E suite | PARTIAL | Counts and provider/MCP/connector/audit records are live; agent completion ratio is derived from persisted terminal runs. There is no independent evaluation success metric or complete model latency rollup. |
| PH7-03 agent management | `server.mjs:/api/agents`; `dashboard/public/app.js:agents/showAgentEditor` | API integration tests | PARTIAL | Profile CRUD/lifecycle/history actions are wired; activation has no real evaluation runner and dashboard E2E is incomplete. |
| PH7-04 run inspector and collaboration | `server.mjs:/api/canvas`, run subtask/event/blackboard/artifact routes; `dashboard/public/app.js:canvas/inspectRun` | `browser-dashboard.integration.test.mjs` and integration suite | PARTIAL | Uses persisted execution data; not all event types and views have dashboard E2E evidence. |
| PH7-05 provider/model and MCP/connector centres | provider, model, MCP, connector APIs; dashboard settings/tools/connectors | daemon integration tests | PARTIAL | Provider and MCP operations exist; native OAuth connectors are not implemented. |
| PH7-06 memory explorer and workflow centre | memory CRUD/search and workflow APIs; dashboard memory/canvas | `dashboard-auth.test.mjs`, `dashboard-operations.integration.test.mjs`, workflow/browser integration | PARTIAL | Search/edit/delete/expiry/permissions and saved workflow export are wired; large lists are not virtualized. |
| PH7-07 real-time, pagination and scale | run SSE replay; paged collection and run views | existing SSE/runtime tests; dashboard E2E | PARTIAL | EventSource reconnects with persisted run replay; no WebSocket path and no hundreds/thousands-scale benchmark. |

## Phase 8 — Security, autonomy and governance (PARTIAL)

| Priority | Implementation task | Current evidence / acceptance test |
|---|---|---|
| P0 | Audit every side-effecting connector and tool path for central policy dispatch; enumerate required permission tiers and test attempts to bypass. | Runtime/ToolRegistry policy tests pass; full repository-wide bypass proof remains open. |
| P0 | Finish sandbox support with tested macOS/Linux isolation, descendant cleanup, CPU/process/memory limits, and environment filtering. | macOS `sandbox-exec` aborts on this host and ORCA fails closed; Linux bwrap is unverified here. |
| P0 | Add adversarial tests for traversal/symlinks, SSRF/rebinding, secret exfiltration, cross-agent/workspace access, forged MCP results, CSRF, and approval replay. | Current point tests cover some policy/approval/browser cases; required matrix is incomplete. |
| P0 | Protect audit provenance against direct database tampering or document/verify the host threat boundary. | SQLite update/delete triggers tested; direct file access remains outside protection. |
| P1 | Add field-level data classification/taint propagation and independent content validators for research, email, document and connector inputs. | Runtime currently distinguishes untrusted turns; semantic prompt-injection resistance is not proven. |
| P2 | Build deterministic skill evaluation and safe activation/rollback. | Activation is deliberately disabled with HTTP 501 until an evaluator exists; caller-supplied pass claims are rejected. |
| P2 | Expand deterministic agent evaluation with independent correctness/evidence validators, user correction capture, and benchmarks. | Persisted run-derived metrics gate agent activation; correctness and user corrections are marked unverified/unavailable. |
| P2 | Finish proposal review and application workflow with immutable diff, tests, atomic versioning, rollback, and no permission widening. | Proposal API validates evidence/diff/risks/tests and rejects widening; review UI and apply pipeline remain incomplete. |
| P3 | Verify autonomy-mode behavior across all connector classes and ensure only explicit low-risk grants auto-run. | Core policy matrix and dashboard settings are covered; complete connector matrix remains open. |

Do not mark Phase 8 complete until these P0 gates pass and the remaining P1–P3 acceptance evidence is recorded. Details: [`PHASE8_SECURITY_GOVERNANCE.md`](./PHASE8_SECURITY_GOVERNANCE.md).

## Phase 9 — Quality engineering and production reliability (PARTIAL)

| Area | Evidence | Status / open work |
|---|---|---|
| Test pyramid | Unit/contract tests and local provider, MCP, workflow, collaboration, security, browser/dashboard E2E integration tests are in `packages/daemon/test`; `npm run test:unit` and `npm run test:integration` partition entry points. | PARTIAL: no complete daemon crash, provider/Ollama restart, SQLite corruption/contention, full connector recovery, or all-dashboard reconnect matrix. |
| Deterministic mode | Mock providers, fake MCP and HTTP servers, SQLite fixtures, controlled browser sites; required `npm test` uses no paid API. | PARTIAL: optional external web test is skipped without `ORCA_EXTERNAL_TESTS=1`; live model/GPU runs are not required. |
| Task evaluation | `benchmarks/tasks.json`, `scripts/evaluate-routing.mjs`, `benchmark.test.mjs`. | PARTIAL: static smoke only; 2026-12-30 run measured 20% expected-agent match, 60% expected-tool recall, 100% for one policy case. It does not execute agents or measure correctness/completion/delegation. |
| Model evaluation | Existing provider protocol tests use deterministic fixture servers. | OPEN: no actual local model comparison against ORCA workloads, independent correctness validation, throughput or memory profile. |
| Performance | `scripts/performance.mjs` records local plan construction and in-memory SQLite baselines in `docs/VERIFICATION_REPORT.md`. | PARTIAL: no daemon/model/MCP/dashboard/disk-backed contention or scale measurements; no SLOs or improvements claimed. |
| CI/CD | `.github/workflows/ci.yml` runs lint, typecheck, build, deterministic tests, package validation, routing/performance harness and npm audit. | PARTIAL: Linux CI is configured; native macOS/Linux/Windows secret stores, live providers and GPU checks are environment specific and remain optional. |
| Single release verification | `npm run verify` writes environment, commit, timestamp, command statuses, test skips, audit output, baseline and backlog details. | PASS for report generation. The command exits nonzero while any open implementation backlog items remain, as intended. |

See [`QUALITY_ENGINEERING.md`](./QUALITY_ENGINEERING.md) for command semantics, result interpretation and the remaining reliability matrix.

## Phase 10 — Production packaging and release (PARTIAL)

| Requirement | Evidence | Status |
|---|---|---|
| Install/setup | `scripts/setup-macos.sh`, `setup-linux.sh`, `setup-windows.ps1`, Node 22 preflight | PARTIAL: macOS preflight was run here; Linux and Windows target-host setup/runtime are unverified. |
| First-run | Manual local-model and dashboard sequence in `docs/INSTALLATION.md` | PARTIAL: no interactive onboarding wizard; Ollama/model and MCP connectivity are environment-dependent. |
| CLI | `bin/orca.mjs`, `docs/CLI_REFERENCE.md`, `packages/daemon/test/cli.test.mjs` | PARTIAL: lifecycle/status/doctor and DB check/backup/restore have fixtures; authenticated provider/model/MCP/run operations need complete E2E coverage. |
| DB backup/restore | `orca db backup/restore/check`; `VACUUM INTO`, staged integrity check, prior DB/sidecars preserved | PARTIAL: deterministic local fixture passes; no cross-platform or production-shaped upgrade/restore matrix and no automatic pre-migration backup. |
| CI/release verification | `.github/workflows/ci.yml`; `npm run verify` outputs `docs/VERIFICATION_REPORT.md` | PARTIAL: CI config exists; backlog gate remains red by design while requirements are open. |
| Observability | Existing local structured error audit/log and run history; CLI log tail | PARTIAL: no complete metrics endpoint or opt-in telemetry/support bundle. |
| Release artifacts/demos | `docs/RELEASE.md`, `docs/EXAMPLES.md`, `docs/PHASE10_ENGINEERING_REPORT.md` | OPEN: no signed/published installer, release tag, upgrade package, rollback artifact, or demo recordings. |

Phase 10 must remain partial until target-OS installs and demos are actually run and a release artifact is verified. See [`PHASE10_ENGINEERING_REPORT.md`](./PHASE10_ENGINEERING_REPORT.md).
