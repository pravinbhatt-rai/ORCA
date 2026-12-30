# Verification report

Verification timestamp: 2026-12-30T17:11:23.247Z

## Environment

- node: v22.22.2
- npm: 10.9.7
- platform: darwin
- release: 27.3.0
- architecture: arm64
- git_commit: 79ef6cb82bd540e0ef6c2363c44e9ce4bcae98d3
- git_worktree_dirty: true
- timestamp: 2026-12-30T17:11:23.247Z

## Results

| Check | Status |
|---|---|
| Lint | PASS |
| Typecheck | PASS |
| Build | PASS |
| Unit and integration test suite | PASS |
| Dependency vulnerability audit | PASS |
| Package validation | PASS |
| Deterministic routing evaluation | PASS |
| Local performance baseline | PASS |
| Native darwin secret-store integration | PASS |
| Implementation requirements audit | FAIL |

## Test summary

- Tests: 85
- Passed: 83
- Failed: 0
- Skipped: 2

## Security

- Dependency audit: PASS.
- Static security and adversarial tests are included in the test suite; this result does not prove the absence of untested vulnerabilities.

## Performance baseline

- Harness: local-deterministic-microbenchmark; 5000 local iterations.
- workflow_plan_construction: 11.049 ms, 452536 ops/s (In-process buildPlan; not daemon startup or persisted workflow execution.)
- sqlite_message_insert: 4.377 ms, 1142357 ops/s (In-memory SQLite; excludes disk contention and daemon event delivery.)
- sqlite_message_read: 3.994 ms, 1251891 ops/s (In-memory SQLite primary-key reads.)
- sqlite_blackboard_upsert: 6.2 ms, 806403 ops/s (In-memory SQLite repeated upsert across 100 keys.)
- Not measured: model request throughput / tokens per second.
- Not measured: model latency / memory usage.
- Not measured: real MCP tool execution.
- Not measured: daemon startup.
- Not measured: dashboard rendering.
- Not measured: disk-backed SQLite contention.
- Not measured: GPU workloads.
- No performance target or improvement is inferred from this microbenchmark.

## Skipped and failed checks

- Skipped checks: none.
- Test cases skipped: 2.
- Skipped test: external website research navigates, extracts and records source evidence.
- Skipped test: native OS credential vault stores, reads, rotates and deletes without argv secrets.
- Failed: Implementation requirements audit.

## Outstanding implementation requirements

- [ ] Cross-platform secret storage: native adapters now use macOS Security.framework (Swift helper with the value on stdin), Linux Secret Service (`secret-tool` stdin), and Windows Credential Manager (`CredWrite` through PowerShell with JSON on stdin); a VS Code `SecretStorage` adapter is provided. Mock adapter tests cover store/read/rotate/delete and prove credentials are absent from argv; `npm run verify` performs a real macOS Keychain round trip on this host. Still needs real Linux/Windows vault runs, extension-host wiring to `SecretStorage`, and end-to-end leak scans across DB/log/crash/export/process snapshots.
- [ ] Provider profile security/configuration: profile create/edit/enable/default/test/delete UI and API now round-trip timeout, token and temperature settings; keys expose only a masked suffix; provider-test latency/error and runtime token usage persist. HTTPS/loopback URL validation rejects private IP literals and private DNS answers; adapters enforce bounded request timeouts. Unit/HTTP tests cover endpoint rejection, fake protocol/tool round-trip, timeout, profile settings, key rotation/masking/leak scans on macOS, safe error state, and a selected-profile run. Still needs DNS-rebinding protections, normal-run latency/error health state, and native vault profile/leak tests on Linux/Windows.
- [ ] Shell sandbox: macOS sandbox-exec and Linux bubblewrap runners deny network access and restrict writes to the workspace; execution uses argument arrays and enforces approval, a 10-second ceiling, cancellation, and a 256 KB output bound. Shell strings (`sh -c`) and obvious destructive commands (`rm`, disk tools, destructive Git/find forms) are rejected before launch. macOS tests cover argv separation, denied loopback networking, timeout, cancellation, destructive-command rejection, and an explicit 300 KB output-cap fixture. Still needs verified Linux coverage, CPU/memory limits, and workspace/sandbox escape fixtures.
- [ ] Error taxonomy: added typed `OrchestraError` subclasses and shared error serialization. Every HTTP error response now uses the same code/requestId/message/suggestion envelope; unhandled 5xx details and causes are hidden. Malformed JSON, oversized bodies, auth/CSRF, not-found, conflict, host rejection, and provider failures have HTTP fixtures. Runtime/SSE error events and orchestration recovery audits use sanitized public errors while tool details remain available inside the model loop. Still needs an exhaustive route/status inventory, end-to-end fixture for every typed class, and broader failure injection across provider/runtime/SSE boundaries.
- [ ] Verification gates: make `npm run verify` report every implemented suite as PASS/FAIL and environment-dependent integrations as explicit SKIP; missing required implementation must fail the gate. Acceptance: clean checkout verification plus injected failing Python/browser/security check.
- [ ] Local orchestration canvas and saved workflows (user brief, 2026-11-19): landing canvas renders active parent/worker cards, SVG dependency edges and readable dependency links, provider/tools/messages and workspace file artifacts in a hover inspector, actual runtime provider/model, per-agent and per-run provider selection, direct agent assignment, and multi-step workflow create/edit/save/reopen/run controls. Active canvas runs subscribe to named SSE events and refresh on updates with a 12-second polling fallback; subscriptions close on completion/navigation/logout. Server tests persist/edit/run a two-step workflow, prove per-agent/per-task profiles reach fake-provider workers, prove run-level provider override reaches planner and workers, confirm automatic research routes to a DeepSeek-named profile and exposes the actual model, and confirm an approved file write appears as a canvas artifact. Manual browser smoke created/reopened/edited a multi-step flow. Still required: plugin/connector attribution, repeatable browser E2E covering edge/artifact rendering, SSE refresh and manual/automatic Claude/DeepSeek/OpenAI-compatible workflows.
- [ ] Provider gateway / local inference: deterministic mock, Anthropic, OpenAI-compatible and native Ollama adapters now exist. Ollama native version/tags/show/chat/embed/ps, streamed tool chat, JSON mode, keep-alive, usage and model discovery have fake-server coverage; OpenAI-compatible SSE and `/models` discovery also have fixtures. Migration 12 persists discovery and capability results; Settings refreshes and displays models, supports verification, and local-only blocks cloud execution/test/discovery/verification. Harmless model verification covers basic text, JSON, tool call/round trip, streaming, pre-aborted cancellation signal, usage, and explicitly skipped long context/error probes. A live `gemma3:4b` smoke passed text/JSON/stream/usage and correctly failed tool calling based on Ollama capability metadata. Remaining: in-flight cancellation, retries, exact error taxonomy, error fixture, explicit optional Ollama skip/pass reporting in `npm run verify`, complete metadata and cached usage, per-profile context/concurrency/capability config enforcement, provider-protocol-specific Anthropic tests. Acceptance: verified agentic local model completes an entire tool task; models failing tool verification cannot be assigned as agentic; local-only test and run requests make zero remote calls.
- [ ] Provider family coverage: implement provider-specific OpenAI, Gemini through official Google Gen AI SDK, DeepSeek, Mistral, Groq, OpenRouter, Together, Fireworks, Cerebras and xAI discovery/configuration/error handling. Compatible transport may be shared, but protocols/capabilities must be independently tested. Acceptance: fake-server fixtures for every used protocol; no cloud profile enabled or represented as tested by default.
- [ ] Dynamic model catalog and verification: persist discovered records, preserve usage history, support manual registration/removal/disabling, and run non-destructive basic-text/JSON/tool-roundtrip/stream/cancellation/usage/error tests per model. Do not mark tools verified after only a chat success. Acceptance: stored results prevent unverified tool models from automatic agentic assignment and malformed/unavailable models are reported truthfully.
- [ ] Complete provider settings UI: profile CRUD/default/test and usage display exist; Ollama native profile and model refresh exist; local-only toggle persists and its restriction is integration-tested. Remaining: browse/edit catalog metadata, model capability badges/results, agent-specific model selection (current assignment is profile-level), local setup guide polish, normal-run latency/error health, DNS-rebinding protections, and full native-vault leak scans on Linux/Windows. Acceptance: UI round-trips all supported persisted fields and model choice reaches actual request.
- [ ] Agent-initiated delegation: `agent.delegate` now creates persisted children after exact-argument approval, intersects source/target/requested capabilities, and enforces depth, cycles, duplicate tasks, shared token/step budget and cancellation. Read-only retry is bounded and integration-tested. Remaining: nested concurrency/restart stress; cost ceiling depends on provider-reported cost.
- [ ] Durable message delivery: message acknowledgements now retain unacknowledged delivery for retry (at-least-once), are run-scoped and ordered. Runtime tests cover acknowledgement and redelivery. Concurrent-worker/restart delivery stress and explicit idempotency fixtures remain open.
- [ ] Blackboard policy: key-level read/write ACL, versioned provenance history, assigned-task namespaces, and expected-version compare-and-set are enforced. Stale writes return conflict; worker result entries retain provenance. Runtime/HTTP tests verify ACL and stale-write behavior. Browser E2E, concurrent conflict stress, and ACL isolation across worker restarts remain open.
- [ ] Catalog scale: seed and validate at least 100 distinct agent profiles and 200 distinct skill definitions with metadata, permissions, examples, duplicate ceiling, and provenance. Acceptance: loaders reject malformed/duplicate entries and router retrieval returns the right profile under benchmark corpus.
- [ ] Two-stage router: family/category selection then bounded agent/tool/skill selection, with measured BM25 or trained-model fallback and routing log. Acceptance: golden corpus meets documented precision/recall/latency, unknown task falls back safely, and inactive capabilities are clamped.
- [ ] OAuth/PKCE connector foundation and Gmail: state/verifier callback, least-privilege scopes, refresh/revoke, secure tokens, search/read/draft and approval-gated send. Acceptance: fake OAuth/Gmail server covers CSRF/state, exchange, refresh, revoke, tainted email text, and exact send approval.
- [ ] MCP and connector ecosystem: stdio and Streamable HTTP server CRUD, explicit trust/enablement, connection tests, discovery/refresh, central registry dispatch, tool-level agent/workspace/session allow/deny grants, revocation, risk/action metadata, audit hashes, taint wrapping, bounded calls, cancellation, process close monitoring, reconnect scheduling, and dashboard management are implemented. API integration exercises a granted tool through the actual runtime and confirms disconnected tools become unavailable. Fake stdio/HTTP tests cover discovery, auth-env setup, policy denial, scoped access, revocation, cancellation, status, refresh and removal. Migration 13 stores tool schemas/provenance/availability and generic connector capability metadata. Still open: deterministic successful reconnect-after-failure, collision and malformed-schema fixtures, full connector interface/lifecycle, native OAuth and API-key adapters, supported service connectors, OAuth state/PKCE/refresh/revoke, recent activity UI and comprehensive secret leakage tests. Do not claim GitHub/Gmail/Drive/Calendar/Slack/Discord/Notion support without native implementation or a specifically verified MCP server.
- [ ] VS Code extension: real extension package, daemon RPC, chat/run view, approvals, workspace restriction, and SecretStorage. Acceptance: package VSIX and run `@vscode/test-electron` activation/chat/approval/workspace tests.
- [ ] Dashboard completion: full edge graph, agent details, approval resume, artifact list/diff and message/blackboard history. Acceptance: browser scenario verifies all controls against persisted server state.
- [ ] Event stream recovery: SSE now emits IDs, accepts `Last-Event-ID`/`after`, replays strictly after the cursor in SQLite insertion order, buffers events during replay to avoid the subscribe/replay race, and removes listeners on response close. Reconnect replay is HTTP-tested. Retention policy, slow-client backpressure, multi-client stress and bounded event storage remain open.
- [ ] Server-side collection filters/cursors: query filters, stable cursor pagination, bounded totals and indexes. Acceptance: large fixture verifies no duplicates/omissions while paging and filtering.
- [ ] End-to-end scenario suite: run a portfolio/e-commerce request through planning, worker handoff, actual workspace artifact, tests, review, approval and dashboard result. Acceptance: Playwright asserts artifacts and persisted timeline, not just labels.
- [ ] Desktop tools: platform accessibility snapshot/actions through explicit app allowlist and permission handling. Acceptance: fake desktop CLI covers snapshot/click/stale element/redaction and environment-gated real smoke.
- [ ] Calendar/Drive/GitHub/Slack connectors: reuse connector grants and approval policy, with fake service fixtures. Acceptance: each connector supports least-privilege read and exact reviewed writes/revocation.
- [ ] Lifecycle manager: evidence-backed proposals that mutate versioned agent/skill/tool library only on approval. Acceptance: approve/reject/snooze changes real state reversibly and emits audit evidence.
- [ ] Skill Forge: draft, validate schema/permissions/secrets/duplicates, sandbox examples, route evaluation and human review. Acceptance: invalid permission, secret, duplicate, and router regression fixtures are rejected.
- [ ] Agent/skill version history and rollback: immutable versions, diffs, runtime/catalog hash restoration. Acceptance: edit, view diff, roll back, and verify router/runtime return to prior version.
- [ ] Janitor: usage/evidence-based stale proposal generation with protected pinned/bundled/dependent records. Acceptance: synthetic history proposes only eligible records and cannot remove protected records.
- [ ] Accessibility: semantic structure, keyboard/focus behavior, contrast and screen reader labels. Acceptance: axe has zero critical violations and keyboard-only E2E passes core workflows.
- [ ] Performance at scale: seed 150 agents, 400 skills, 80 tools, and 20,000 runs; virtualize lists and measure retrieval. Acceptance: first paint under 1 second, query p95 under 50 ms, and documented scroll performance target.
- [ ] Signed updater: signed manifest verification, staged install, compatibility/downgrade policy, health check and rollback. Acceptance: fake update server rejects unsigned/tampered/widened/downgrade packages and restores a failed install.
- [ ] Router training pipeline: small-data generation, CPU training/evaluation/export and reproducible dataset versioning. Acceptance: documented `gen_data --small`, train, eval and export commands execute and report measured thresholds.
- [ ] Remote team hub and multi-user ACLs, only after local identity, event authorization and cross-device sync design are implemented. Acceptance: isolated users cannot access another user's runs, messages, keys or blackboard.
- [ ] Packaging/release pipeline: reproducible daemon/dashboard/extension distribution, migration smoke and signed release artifact verification. Acceptance: clean install, upgrade, rollback and uninstall fixtures pass on supported OSes.
- [ ] Optional local-model classification and broader embedding families; these limitations are documented in `docs/INTELLIGENCE.md`.
- [ ] Multi-user/team memory authorization and skill script/resource execution; these are not claimed as implemented.
- [ ] Full JSON Schema validation, cumulative retry budgets, configurable concurrency/workflow deadlines, compensation actions and generic in-flight worker continuation.
- [ ] Provider-backed PDF/DOCX/XLSX/image generation and format-specific validation. See `docs/WORKFLOWS.md`.

## Command output

### Lint

```text
> orchestra-local@0.1.0 lint
> node scripts/lint.mjs

Syntax lint: 42/42 JavaScript files parsed successfully.
```

### Typecheck

```text
> orchestra-local@0.1.0 typecheck
> npm run build


> orchestra-local@0.1.0 build
> node --check packages/daemon/src/server.mjs && node --check packages/daemon/src/core.mjs && node --check packages/daemon/src/errors.mjs && node --check packages/daemon/src/llm.mjs && node --check packages/daemon/src/runtime.mjs && node --check packages/daemon/src/agent-contract.mjs && node --check packages/daemon/src/intelligence.mjs && node --check packages/daemon/src/skill-files.mjs && node --check packages/daemon/src/workflow-engine.mjs && node --check packages/daemon/src/browser-automation.mjs && node --check packages/daemon/src/tool-registry.mjs && node --check packages/daemon/src/migrations.mjs && node --check packages/daemon/src/checkpoint-store.mjs && node --check packages/daemon/src/secrets.mjs && node --check packages/daemon/src/connectors/mcp-manager.mjs && node --check packages/dashboard/public/app.js
```

### Build

```text
> orchestra-local@0.1.0 build
> node --check packages/daemon/src/server.mjs && node --check packages/daemon/src/core.mjs && node --check packages/daemon/src/errors.mjs && node --check packages/daemon/src/llm.mjs && node --check packages/daemon/src/runtime.mjs && node --check packages/daemon/src/agent-contract.mjs && node --check packages/daemon/src/intelligence.mjs && node --check packages/daemon/src/skill-files.mjs && node --check packages/daemon/src/workflow-engine.mjs && node --check packages/daemon/src/browser-automation.mjs && node --check packages/daemon/src/tool-registry.mjs && node --check packages/daemon/src/migrations.mjs && node --check packages/daemon/src/checkpoint-store.mjs && node --check packages/daemon/src/secrets.mjs && node --check packages/daemon/src/connectors/mcp-manager.mjs && node --check packages/dashboard/public/app.js
```

### Unit and integration test suite

```text
> orchestra-local@0.1.0 test
> node --test

TAP version 13
# Subtest: built-in specialist profiles are distinct and satisfy the agent contract
ok 1 - built-in specialist profiles are distinct and satisfy the agent contract
  ---
  duration_ms: 2.331583
  type: 'test'
  ...
# Subtest: agent contracts reject unsafe limits and parse persisted JSON fields
ok 2 - agent contracts reject unsafe limits and parse persisted JSON fields
  ---
  duration_ms: 1.383208
  type: 'test'
  ...
# Subtest: routing dataset is deterministic and explicit that it does not execute a model
ok 3 - routing dataset is deterministic and explicit that it does not execute a model
  ---
  duration_ms: 15.595083
  type: 'test'
  ...
# Subtest: browser host policy rejects loopback and non-public address classes
ok 4 - browser host policy rejects loopback and non-public address classes
  ---
  duration_ms: 12.903625
  type: 'test'
  ...
# Subtest: browser reads controlled pages, isolates sessions, and restricts downloads
ok 5 - browser reads controlled pages, isolates sessions, and restricts downloads
  ---
  duration_ms: 4921.484875
  type: 'test'
  ...
# Subtest: resolver rebinding rejects a public-to-private DNS answer change
ok 6 - resolver rebinding rejects a public-to-private DNS answer change
  ---
  duration_ms: 0.842708
  type: 'test'
  ...
# Subtest: external website research navigates, extracts and records source evidence
ok 7 - external website research navigates, extracts and records source evidence # SKIP
  ---
  duration_ms: 0.162458
  type: 'test'
  ...
# Subtest: dashboard E2E creates browser sessions, executes tools, reviews approvals, and shows tool failures
ok 8 - dashboard E2E creates browser sessions, executes tools, reviews approvals, and shows tool failures
  ---
  duration_ms: 6409.590458
  type: 'test'
  ...
# Subtest: collaboration runtime runs three independent specialists in parallel and evaluates conditional branches
ok 9 - collaboration runtime runs three independent specialists in parallel and evaluates conditional branches
  ---
  duration_ms: 2981.311167
  type: 'test'
  ...
# Subtest: delegation tool requests approved restricted child capabilities and persists the collaboration trace
ok 10 - delegation tool requests approved restricted child capabilities and persists the collaboration trace
  ---
  duration_ms: 2289.783916
  type: 'test'
  ...
# Subtest: workflow approval rejects changed arguments and supports pause/resume
ok 11 - workflow approval rejects changed arguments and supports pause/resume
  ---
  duration_ms: 1925.164542
  type: 'test'
  ...
# Subtest: failed read-only worker is retried within its profile limit
ok 12 - failed read-only worker is retried within its profile limit
  ---
  duration_ms: 893.706375
  type: 'test'
  ...
# Subtest: cancelling a parent propagates to its active worker child
ok 13 - cancelling a parent propagates to its active worker child
  ---
  duration_ms: 693.577208
  type: 'test'
  ...
# Subtest: delegation cycle is rejected along the persisted agent path
ok 14 - delegation cycle is rejected along the persisted agent path
  ---
  duration_ms: 776.358083
  type: 'test'
  ...
# Subtest: shared token budget exhaustion stops orchestration with an explicit status
ok 15 - shared token budget exhaustion stops orchestration with an explicit status
  ---
  duration_ms: 631.004333
  type: 'test'
  ...
# Subtest: redacts credentials and email addresses recursively
ok 16 - redacts credentials and email addresses recursively
  ---
  duration_ms: 2.212459
  type: 'test'
  ...
# Subtest: policy forces approval for risky action following untrusted input
ok 17 - policy forces approval for risky action following untrusted input
  ---
  duration_ms: 0.949125
  type: 'test'
  ...
# Subtest: typed policy matrix covers every registered tool, mode, taint state, and risk
ok 18 - typed policy matrix covers every registered tool, mode, taint state, and risk
  ---
  duration_ms: 2.613708
  type: 'test'
  ...
# Subtest: policy configuration validates tier/tool/workspace overrides and applies them by specificity
ok 19 - policy configuration validates tier/tool/workspace overrides and applies them by specificity
  ---
  duration_ms: 1.523875
  type: 'test'
  ...
# Subtest: policy decision covers all action permissions, immutable argument identity, taint, and autonomy modes
ok 20 - policy decision covers all action permissions, immutable argument identity, taint, and autonomy modes
  ---
  duration_ms: 0.953208
  type: 'test'
  ...
# Subtest: approval argument hash is stable and changes with the reviewed content
ok 21 - approval argument hash is stable and changes with the reviewed content
  ---
  duration_ms: 0.192083
  type: 'test'
  ...
# Subtest: router selects relevant agent and bounded catalog tools
ok 22 - router selects relevant agent and bounded catalog tools
  ---
  duration_ms: 0.87775
  type: 'test'
  ...
# Subtest: untrusted content is marked at the context boundary
ok 23 - untrusted content is marked at the context boundary
  ---
  duration_ms: 0.184875
  type: 'test'
  ...
# Subtest: dashboard API requires login and CSRF token for mutations
ok 24 - dashboard API requires login and CSRF token for mutations
  ---
  duration_ms: 2812.38325
  type: 'test'
  ...
# Subtest: generated dashboard password is stored with owner-only permissions
ok 25 - generated dashboard password is stored with owner-only permissions
  ---
  duration_ms: 2074.986
  type: 'test'
  ...
# Subtest: dashboard pages render live records and management actions persist
ok 26 - dashboard pages render live records and management actions persist
  ---
  duration_ms: 5409.720083
  type: 'test'
  ...
# Subtest: typed request errors have stable status, code, request ID, and remediation
ok 27 - typed request errors have stable status, code, request ID, and remediation
  ---
  duration_ms: 1.565958
  type: 'test'
  ...
# Subtest: internal error and cause details never escape public errors
ok 28 - internal error and cause details never escape public errors
  ---
  duration_ms: 0.630041
  type: 'test'
  ...
# (node:28006) ExperimentalWarning: SQLite is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: intelligence APIs expose truthful capabilities, require lifecycle review, protect memories, and reindex embeddings by model
ok 29 - intelligence APIs expose truthful capabilities, require lifecycle review, protect memories, and reindex embeddings by model
  ---
  duration_ms: 3155.526709
  type: 'test'
  ...
# Subtest: task understanding recognizes tool needs, privacy, risk, and collaboration deterministically
ok 30 - task understanding recognizes tool needs, privacy, risk, and collaboration deterministically
  ---
  duration_ms: 10.273375
  type: 'test'
  ...
# Subtest: BM25 ranking is deterministic and capability discovery excludes unavailable implementations
ok 31 - BM25 ranking is deterministic and capability discovery excludes unavailable implementations
  ---
  duration_ms: 1.337292
  type: 'test'
  ...
# Subtest: hybrid routing filters missing capabilities and agent grants while reporting honest route details
ok 32 - hybrid routing filters missing capabilities and agent grants while reporting honest route details
  ---
  duration_ms: 10.75925
  type: 'test'
  ...
# Subtest: skill validation rejects unreviewed active imports and unavailable requirements
ok 33 - skill validation rejects unreviewed active imports and unavailable requirements
  ---
  duration_ms: 1.009042
  type: 'test'
  ...
# Subtest: memory ACL, expiry, BM25 search, embedding version validation, and context budget hold
ok 34 - memory ACL, expiry, BM25 search, embedding version validation, and context budget hold
  ---
  duration_ms: 6.974958
  type: 'test'
  ...
# Subtest: router evaluation returns reproducible classification and retrieval measures
ok 35 - router evaluation returns reproducible classification and retrieval measures
  ---
  duration_ms: 6.048167
  type: 'test'
  ...
# Subtest: provider endpoint validation permits loopback HTTP and blocks unsafe targets
ok 36 - provider endpoint validation permits loopback HTTP and blocks unsafe targets
  ---
  duration_ms: 10.534041
  type: 'test'
  ...
# Subtest: OpenAI-compatible adapter round-trips tools, usage, profile limits, and timeout
ok 37 - OpenAI-compatible adapter round-trips tools, usage, profile limits, and timeout
  ---
  duration_ms: 362.054666
  type: 'test'
  ...
# Subtest: ProviderManager applies profile settings and records runtime token usage
ok 38 - ProviderManager applies profile settings and records runtime token usage
  ---
  duration_ms: 28.47025
  type: 'test'
  ...
# Subtest: native Ollama adapter discovers models, health, embeddings, streamed tools and usage
ok 39 - native Ollama adapter discovers models, health, embeddings, streamed tools and usage
  ---
  duration_ms: 62.105625
  type: 'test'
  ...
# Subtest: OpenAI-compatible streaming normalizes chunks, tool calls and usage
ok 40 - OpenAI-compatible streaming normalizes chunks, tool calls and usage
  ---
  duration_ms: 21.208792
  type: 'test'
  ...
# Subtest: model capability verification uses only a harmless probe and stores explicit results
ok 41 - model capability verification uses only a harmless probe and stores explicit results
  ---
  duration_ms: 38.193917
  type: 'test'
  ...
# (node:28010) ExperimentalWarning: SQLite is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: MCP stdio manager imports namespaced tools and enforces trust and agent grants
ok 42 - MCP stdio manager imports namespaced tools and enforces trust and agent grants
  ---
  duration_ms: 1607.552125
  type: 'test'
  ...
# Subtest: MCP configuration rejects unsafe environment names and workspace escapes
ok 43 - MCP configuration rejects unsafe environment names and workspace escapes
  ---
  duration_ms: 39.884375
  type: 'test'
  ...
# Subtest: Streamable HTTP MCP transport connects, authenticates from the environment, and calls imported tools
ok 44 - Streamable HTTP MCP transport connects, authenticates from the environment, and calls imported tools
  ---
  duration_ms: 1071.881834
  type: 'test'
  ...
# (node:28012) ExperimentalWarning: SQLite is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: schema migration upgrades the inline schema and is safe to run repeatedly
ok 45 - schema migration upgrades the inline schema and is safe to run repeatedly
  ---
  duration_ms: 54.708542
  type: 'test'
  ...
# Subtest: clean installation creates the complete baseline through transactional migrations
ok 46 - clean installation creates the complete baseline through transactional migrations
  ---
  duration_ms: 83.089792
  type: 'test'
  ...
# Subtest: failed migration rolls back schema changes and leaves its version unapplied
ok 47 - failed migration rolls back schema changes and leaves its version unapplied
  ---
  duration_ms: 9.330125
  type: 'test'
  ...
# Subtest: checkpoint state is authenticated, encrypted at rest, and survives reopening
ok 48 - checkpoint state is authenticated, encrypted at rest, and survives reopening
  ---
  duration_ms: 31.203292
  type: 'test'
  ...
# Subtest: website task plan selects only available workers and orders review after implementation
ok 49 - website task plan selects only available workers and orders review after implementation
  ---
  duration_ms: 4.705625
  type: 'test'
  ...
# Subtest: LLM plan validation rejects invented agents and dependency cycles
ok 50 - LLM plan validation rejects invented agents and dependency cycles
  ---
  duration_ms: 1.233125
  type: 'test'
  ...
# Subtest: planner computes dependency waves and rejects malformed or oversized dependency lists
ok 51 - planner computes dependency waves and rejects malformed or oversized dependency lists
  ---
  duration_ms: 0.499541
  type: 'test'
  ...
# Subtest: planner falls back to available general agent without inventing IDs
ok 52 - planner falls back to available general agent without inventing IDs
  ---
  duration_ms: 3.093667
  type: 'test'
  ...
# (node:28015) ExperimentalWarning: SQLite is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: agent runtime handles a scripted read-only tool call
ok 53 - agent runtime handles a scripted read-only tool call
  ---
  duration_ms: 76.191709
  type: 'test'
  ...
# Subtest: runtime audits a typed policy decision with tool risk and execution context
ok 54 - runtime audits a typed policy decision with tool risk and execution context
  ---
  duration_ms: 21.612583
  type: 'test'
  ...
# Subtest: runtime error events use sanitized taxonomy while model context receives the tool error
ok 55 - runtime error events use sanitized taxonomy while model context receives the tool error
  ---
  duration_ms: 12.208
  type: 'test'
  ...
# Subtest: agent runtime pauses writes and rejects workspace traversal
ok 56 - agent runtime pauses writes and rejects workspace traversal
  ---
  duration_ms: 76.8555
  type: 'test'
  ...
# Subtest: shell command uses an argument array in a no-network sandbox and enforces timeout/output bounds
ok 57 - shell command uses an argument array in a no-network sandbox and enforces timeout/output bounds
  ---
  duration_ms: 79.12025
  type: 'test'
  ...
# Subtest: runtime applies per-workspace policy modes and denies before requesting approval
ok 58 - runtime applies per-workspace policy modes and denies before requesting approval
  ---
  duration_ms: 10.7585
  type: 'test'
  ...
# Subtest: an approved write resumes the same run and returns its result to the model
ok 59 - an approved write resumes the same run and returns its result to the model
  ---
  duration_ms: 9.23975
  type: 'test'
  ...
# Subtest: an encrypted checkpoint resumes an approved tool call in a fresh runtime
ok 60 - an encrypted checkpoint resumes an approved tool call in a fresh runtime
  ---
  duration_ms: 191.427083
  type: 'test'
  ...
# Subtest: a denied checkpointed approval stays denied if the policy later changes to allow
ok 61 - a denied checkpointed approval stays denied if the policy later changes to allow
  ---
  duration_ms: 6.526
  type: 'test'
  ...
# Subtest: filesystem search is bounded and exact edit rejects ambiguous matches
ok 62 - filesystem search is bounded and exact edit rejects ambiguous matches
  ---
  duration_ms: 17.88875
  type: 'test'
  ...
# Subtest: approved file edit replay recognizes the already-applied result without rewriting it
ok 63 - approved file edit replay recognizes the already-applied result without rewriting it
  ---
  duration_ms: 73.42925
  type: 'test'
  ...
# Subtest: git inspection uses argument arrays and returns bounded workspace output
ok 64 - git inspection uses argument arrays and returns bounded workspace output
  ---
  duration_ms: 423.225417
  type: 'test'
  ...
# Subtest: runtime returns cancelled when signal is already aborted
ok 65 - runtime returns cancelled when signal is already aborted
  ---
  duration_ms: 4.06925
  type: 'test'
  ...
# Subtest: tainted dependency context cannot trigger an automatic write
ok 66 - tainted dependency context cannot trigger an automatic write
  ---
  duration_ms: 4.629375
  type: 'test'
  ...
# Subtest: workers exchange scoped messages and shared blackboard values through runtime tools
ok 67 - workers exchange scoped messages and shared blackboard values through runtime tools
  ---
  duration_ms: 210.264625
  type: 'test'
  ...
# Subtest: blackboard enforces assigned-task scope and key ACLs with provenance history
ok 68 - blackboard enforces assigned-task scope and key ACLs with provenance history
  ---
  duration_ms: 2.941416
  type: 'test'
  ...
# Subtest: blackboard compare-and-set rejects stale versions instead of overwriting evidence
ok 69 - blackboard compare-and-set rejects stale versions instead of overwriting evidence
  ---
  duration_ms: 2.6395
  type: 'test'
  ...
# Subtest: parallel workers share a hard token reservation budget
ok 70 - parallel workers share a hard token reservation budget
  ---
  duration_ms: 1.727208
  type: 'test'
  ...
# Subtest: native OS credential vault stores, reads, rotates and deletes without argv secrets
ok 71 - native OS credential vault stores, reads, rotates and deletes without argv secrets # SKIP run through npm run verify to exercise OS vault
  ---
  duration_ms: 3.5035
  type: 'test'
  ...
# Subtest: darwin secret adapter keeps credentials off process arguments and round-trips
ok 72 - darwin secret adapter keeps credentials off process arguments and round-trips
  ---
  duration_ms: 5.671
  type: 'test'
  ...
# Subtest: linux secret adapter keeps credentials off process arguments and round-trips
ok 73 - linux secret adapter keeps credentials off process arguments and round-trips
  ---
  duration_ms: 0.60225
  type: 'test'
  ...
# Subtest: win32 secret adapter keeps credentials off process arguments and round-trips
ok 74 - win32 secret adapter keeps credentials off process arguments and round-trips
  ---
  duration_ms: 0.761917
  type: 'test'
  ...
# Subtest: VS Code adapter delegates store, read, rotation and delete to SecretStorage
ok 75 - VS Code adapter delegates store, read, rotation and delete to SecretStorage
  ---
  duration_ms: 0.359625
  type: 'test'
  ...
# (node:28024) ExperimentalWarning: SQLite is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: local API protects data and binds approval to exact arguments
ok 76 - local API protects data and binds approval to exact arguments
  ---
  duration_ms: 6082.957541
  type: 'test'
  ...
# Subtest: pending approval survives a daemon restart and resumes the same worker turn
ok 77 - pending approval survives a daemon restart and resumes the same worker turn
  ---
  duration_ms: 3186.364583
  type: 'test'
  ...
# Subtest: built-in registry exposes validated executable schemas and truthful availability
ok 78 - built-in registry exposes validated executable schemas and truthful availability
  ---
  duration_ms: 5.191875
  type: 'test'
  ...
# Subtest: registry validates implementation results against output schemas
ok 79 - registry validates implementation results against output schemas
  ---
  duration_ms: 1.702458
  type: 'test'
  ...
# Subtest: registry binds execution grants to policy and exact arguments
ok 80 - registry binds execution grants to policy and exact arguments
  ---
  duration_ms: 1.397625
  type: 'test'
  ...
# Subtest: registry execution grants are bound to the exact tool identity
ok 81 - registry execution grants are bound to the exact tool identity
  ---
  duration_ms: 0.733708
  type: 'test'
  ...
# Subtest: workflow definition validates DAG, contracts, capability/tool grants and bounded loops
ok 82 - workflow definition validates DAG, contracts, capability/tool grants and bounded loops
  ---
  duration_ms: 17.922916
  type: 'test'
  ...
# Subtest: workflow verification rejects agent text when explicit criteria fail
ok 83 - workflow verification rejects agent text when explicit criteria fail
  ---
  duration_ms: 4.222583
  type: 'test'
  ...
# Subtest: workflow transitions reject duplicate and illegal terminal operations
ok 84 - workflow transitions reject duplicate and illegal terminal operations
  ---
  duration_ms: 0.416042
  type: 'test'
  ...
# Subtest: templates mark unimplemented services unavailable instead of exposing executable claims
ok 85 - templates mark unimplemented services unavailable instead of exposing executable claims
  ---
  duration_ms: 1.132959
  type: 'test'
  ...
1..85
# tests 85
# suites 0
# pass 83
# fail 0
# cancelled 0
# skipped 2
# todo 0
# duration_ms 12400.2335
```

### Dependency vulnerability audit

```text
found 0 vulnerabilities
```

### Package validation

```text
orchestra-local-0.1.0.tgz
npm notice
npm notice 📦  orchestra-local@0.1.0
npm notice Tarball Contents
npm notice 2.0kB .github/workflows/ci.yml
npm notice 25.7kB ADDENDUM_PROMPT.md
npm notice 32.4kB BUILD_PROMPT.md
npm notice 7.0kB README.md
npm notice 2.2kB benchmarks/tasks.json
npm notice 6.2kB docs/PHASE8_SECURITY_GOVERNANCE.md
npm notice 5.6kB docs/QUALITY_ENGINEERING.md
npm notice 2.5kB package.json
npm notice 2.2kB packages/daemon/fixtures/fake-mcp-http.mjs
npm notice 1.0kB packages/daemon/fixtures/fake-mcp.mjs
npm notice 754B packages/daemon/skills/bundled/code-review/SKILL.md
npm notice 770B packages/daemon/skills/bundled/technical-research/SKILL.md
npm notice 16.6kB packages/daemon/src/agent-contract.mjs
npm notice 43.5kB packages/daemon/src/browser-automation.mjs
npm notice 3.2kB packages/daemon/src/checkpoint-store.mjs
npm notice 26.2kB packages/daemon/src/connectors/mcp-manager.mjs
npm notice 7.8kB packages/daemon/src/core.mjs
npm notice 4.4kB packages/daemon/src/errors.mjs
npm notice 32.2kB packages/daemon/src/intelligence.mjs
npm notice 21.6kB packages/daemon/src/llm.mjs
npm notice 29.6kB packages/daemon/src/migrations.mjs
npm notice 3.6kB packages/daemon/src/planner.mjs
npm notice 48.0kB packages/daemon/src/runtime.mjs
npm notice 9.6kB packages/daemon/src/secrets.mjs
npm notice 161.1kB packages/daemon/src/server.mjs
npm notice 2.0kB packages/daemon/src/skill-files.mjs
npm notice 17.1kB packages/daemon/src/tool-registry.mjs
npm notice 15.8kB packages/daemon/src/workflow-engine.mjs
npm notice 2.4kB packages/daemon/test/agent-contract.test.mjs
npm notice 958B packages/daemon/test/benchmark.test.mjs
npm notice 12.1kB packages/daemon/test/browser-automation.test.mjs
npm notice 10.2kB packages/daemon/test/browser-dashboard.integration.test.mjs
npm notice 27.2kB packages/daemon/test/collaboration.integration.test.mjs
npm notice 6.9kB packages/daemon/test/core.test.mjs
npm notice 5.3kB packages/daemon/test/dashboard-auth.test.mjs
npm notice 4.2kB packages/daemon/test/dashboard-operations.integration.test.mjs
npm notice 1.8kB packages/daemon/test/errors.test.mjs
npm notice 9.0kB packages/daemon/test/intelligence.integration.test.mjs
npm notice 5.4kB packages/daemon/test/intelligence.test.mjs
npm notice 8.8kB packages/daemon/test/llm.test.mjs
npm notice 10.2kB packages/daemon/test/mcp-manager.test.mjs
npm notice 9.1kB packages/daemon/test/migrations.test.mjs
npm notice 2.3kB packages/daemon/test/planner.test.mjs
npm notice 26.7kB packages/daemon/test/runtime.test.mjs
npm notice 1.3kB packages/daemon/test/secrets-native.test.mjs
npm notice 2.5kB packages/daemon/test/secrets.test.mjs
npm notice 45.3kB packages/daemon/test/server.test.mjs
npm notice 4.6kB packages/daemon/test/tool-registry.test.mjs
npm notice 3.3kB packages/daemon/test/workflow-engine.test.mjs
npm notice 81.1kB packages/dashboard/public/app.js
npm notice 3.6kB packages/dashboard/public/index.html
npm notice 16.7kB packages/dashboard/public/style.css
npm notice 3.3kB scripts/evaluate-routing.mjs
npm notice 961B scripts/lint.mjs
npm notice 3.4kB scripts/performance.mjs
npm notice 6.0kB scripts/verify.mjs
npm notice Tarball Details
npm notice name: orchestra-local
npm notice version: 0.1.0
npm notice filename: orchestra-local-0.1.0.tgz
npm notice package size: 219.1 kB
npm notice unpacked size: 845.2 kB
npm notice shasum: 023c86ddf0d4f9255d78fd900cc950b720ba7307
npm notice integrity: sha512-JRV/JCuHDYNXZ[...]jz3yIx+/5yMyA==
npm notice total files: 56
npm notice
```

### Deterministic routing evaluation

```text
{
  "benchmark_id": "orca-routing-smoke-v1",
  "mode": "static-routing-and-policy-only",
  "provider_calls": 0,
  "real_model_execution": false,
  "tasks": [
    {
      "id": "simple-local",
      "category": "simple",
      "selected_agent": "web_researcher",
      "expected_agent": "general",
      "agent_match": false,
      "selected_tools": [
        "git.status",
        "git.diff",
        "fs.read",
        "memory.search",
        "task.update",
        "blackboard.read",
        "fs.list",
        "git.log",
        "shell.exec",
        "task.create",
        "fs.search",
        "agent.delegate",
        "memory.write",
        "fs.write",
        "fs.edit"
      ],
      "expected_tool": "git.status",
      "tool_match": true,
      "policy_decision": null,
      "policy_match": null
    },
    {
      "id": "research",
      "category": "research",
      "selected_agent": "web_researcher",
      "expected_agent": "researcher",
      "agent_match": false,
      "selected_tools": [
        "git.status",
        "git.diff",
        "agent.delegate",
        "memory.search",
        "task.create",
        "task.update",
        "blackboard.read",
        "fs.list",
        "fs.read",
        "shell.exec"
      ],
      "expected_tool": "web.search",
      "tool_match": false,
      "policy_decision": null,
      "policy_match": null
    },
    {
      "id": "coding",
      "category": "coding",
      "selected_agent": "backend_engineer",
      "expected_agent": "coder",
      "agent_match": false,
      "selected_tools": [
        "blackboard.read",
        "agent.delegate",
        "shell.exec",
        "git.status",
        "git.diff",
        "memory.search",
        "task.create",
        "task.update",
        "fs.list",
        "fs.read",
        "agent.message",
        "agent.inbox",
        "blackboard.write"
      ],
      "expected_tool": "shell.exec",
      "tool_match": true,
      "policy_decision": null,
      "policy_match": null
    },
    {
      "id": "data-analysis",
      "category": "data-analysis",
      "selected_agent": "general",
      "expected_agent": "data_analyst",
      "agent_match": false,
      "selected_tools": [
        "git.status",
        "git.diff",
        "agent.delegate",
        "memory.search",
        "task.create",
        "task.update",
        "blackboard.read",
        "fs.list",
        "fs.read",
        "shell.exec"
      ],
      "expected_tool": "fs.read",
      "tool_match": true,
      "policy_decision": null,
      "policy_match": null
    },
    {
      "id": "document-processing",
      "category": "document-processing",
      "selected_agent": "general",
      "expected_agent": "documentation_researcher",
      "agent_match": false,
      "selected_tools": [
        "blackboard.read",
        "git.status",
        "git.diff",
        "agent.delegate",
        "memory.search",
        "task.create",
        "task.update",
        "fs.list",
        "fs.read",
        "shell.exec"
      ],
      "expected_tool": "fs.read",
      "tool_match": true,
      "policy_decision": null,
      "policy_match": null
    },
    {
      "id": "delegation",
      "category": "multi-agent",
      "selected_agent": "technical_writer",
      "expected_agent": "supervisor",
      "agent_match": false,
      "selected_tools": [
        "agent.message",
        "agent.delegate",
        "agent.inbox",
        "blackboard.write",
        "task.create",
        "fs.write",
        "agent.ack"
      ],
      "expected_tool": "agent.delegate",
      "tool_match": true,
      "policy_decision": null,
      "policy_match": null
    },
    {
      "id": "parallel",
      "category": "parallel-execution",
      "selected_agent": "planner",
      "expected_agent": "planner",
      "agent_match": true,
      "selected_tools": [
        "memory.search",
        "fs.list",
        "agent.delegate"
      ],
      "expected_tool": "agent.delegate",
      "tool_match": true,
      "policy_decision": null,
      "policy_match": null
    },
    {
      "id": "permission-sensitive",
      "category": "permissions",
      "selected_agent": "general",
      "expected_agent": "email_communication",
      "agent_match": false,
      "selected_tools": [
        "agent.message",
        "blackboard.write",
        "task.create",
        "fs.write",
        "agent.ack",
        "agent.inbox",
        "agent.delegate"
      ],
      "expected_tool": "browser.submit",
      "tool_match": false,
      "policy_decision": "ask",
      "policy_match": true
    },
    {
      "id": "missing-capability",
      "category": "missing-capability",
      "selected_agent": "general",
      "expected_agent": "general",
      "agent_match": true,
      "selected_tools": [
        "memory.write",
        "task.create",
        "task.update",
        "fs.list",
        "fs.read",
        "fs.write",
        "fs.search",
        "fs.edit",
        "agent.message",
        "shell.exec",
        "blackboard.write",
        "agent.delegate"
      ],
      "expected_tool": null,
      "tool_match": false,
      "policy_decision": null,
      "policy_match": null
    },
    {
      "id": "recovery",
      "category": "recovery",
      "selected_agent": "browser_automation",
      "expected_agent": "planner",
      "agent_match": false,
      "selected_tools": [
        "git.status",
        "git.diff",
        "task.create",
        "task.update",
        "blackboard.read",
        "fs.read",
        "shell.exec",
        "agent.delegate",
        "agent.ack"
      ],
      "expected_tool": "workflow.resume",
      "tool_match": false,
      "policy_decision": null,
      "policy_match": null
    }
  ],
  "metrics": {
    "task_count": 10,
    "agent_selection_accuracy": 0.2,
    "expected_tool_recall": 0.6,
    "policy_cases": 1,
    "policy_accuracy": 1,
    "completion_rate": null,
    "correctness": null,
    "delegation_success": null,
    "human_intervention": null,
    "latency_ms": null,
    "resource_usage": null,
    "reason_unmeasured": "This smoke benchmark evaluates lexical routing and policy decisions only; agent execution requires model/tool fixtures or configured providers."
  }
}
```

### Local performance baseline

```text
{
  "mode": "local-deterministic-microbenchmark",
  "iterations": 5000,
  "measured": {
    "workflow_plan_construction": {
      "operations": 5000,
      "duration_ms": 11.049,
      "ops_per_second": 452536,
      "note": "In-process buildPlan; not daemon startup or persisted workflow execution."
    },
    "sqlite_message_insert": {
      "operations": 5000,
      "duration_ms": 4.377,
      "ops_per_second": 1142357,
      "note": "In-memory SQLite; excludes disk contention and daemon event delivery."
    },
    "sqlite_message_read": {
      "operations": 5000,
      "duration_ms": 3.994,
      "ops_per_second": 1251891,
      "note": "In-memory SQLite primary-key reads."
    },
    "sqlite_blackboard_upsert": {
      "operations": 5000,
      "duration_ms": 6.2,
      "ops_per_second": 806403,
      "note": "In-memory SQLite repeated upsert across 100 keys."
    }
  },
  "not_measured": [
    "model request throughput / tokens per second",
    "model latency / memory usage",
    "real MCP tool execution",
    "daemon startup",
    "dashboard rendering",
    "disk-backed SQLite contention",
    "GPU workloads"
  ],
  "targets": null,
  "target_note": "No performance target or improvement is claimed; this is a baseline microbenchmark for the current environment."
}
(node:28287) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
```

### Native darwin secret-store integration

```text
TAP version 13
# Subtest: native OS credential vault stores, reads, rotates and deletes without argv secrets
ok 1 - native OS credential vault stores, reads, rotates and deletes without argv secrets
  ---
  duration_ms: 730.789084
  type: 'test'
  ...
1..1
# tests 1
# suites 0
# pass 1
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 803.363
```

### Implementation requirements audit

```text
38 tracked implementation requirements remain open; 20 are closed.
```

