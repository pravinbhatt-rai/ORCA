# Verification report

Verification timestamp: 2026-12-30T18:04:44.063Z

## Environment

- node: v22.22.2
- npm: 10.9.7
- platform: darwin
- release: 27.3.0
- architecture: arm64
- git_commit: 7e7f296b61e415c82a871aa1de9799fef925dd56
- git_worktree_dirty: true
- timestamp: 2026-12-30T18:04:44.063Z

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

- Tests: 88
- Passed: 86
- Failed: 0
- Skipped: 2

## Security

- Dependency audit: PASS.
- Static security and adversarial tests are included in the test suite; this result does not prove the absence of untested vulnerabilities.

## Performance baseline

- Harness: local-deterministic-microbenchmark; 5000 local iterations.
- workflow_plan_construction: 11.316 ms, 441852 ops/s (In-process buildPlan; not daemon startup or persisted workflow execution.)
- sqlite_message_insert: 4.509 ms, 1108945 ops/s (In-memory SQLite; excludes disk contention and daemon event delivery.)
- sqlite_message_read: 3.804 ms, 1314492 ops/s (In-memory SQLite primary-key reads.)
- sqlite_blackboard_upsert: 6.249 ms, 800080 ops/s (In-memory SQLite repeated upsert across 100 keys.)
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

Syntax lint: 44/44 JavaScript files parsed successfully.
```

### Typecheck

```text
> orchestra-local@0.1.0 typecheck
> npm run build


> orchestra-local@0.1.0 build
> node --check bin/orca.mjs && node --check packages/daemon/src/server.mjs && node --check packages/daemon/src/core.mjs && node --check packages/daemon/src/errors.mjs && node --check packages/daemon/src/llm.mjs && node --check packages/daemon/src/runtime.mjs && node --check packages/daemon/src/agent-contract.mjs && node --check packages/daemon/src/intelligence.mjs && node --check packages/daemon/src/skill-files.mjs && node --check packages/daemon/src/workflow-engine.mjs && node --check packages/daemon/src/browser-automation.mjs && node --check packages/daemon/src/tool-registry.mjs && node --check packages/daemon/src/migrations.mjs && node --check packages/daemon/src/checkpoint-store.mjs && node --check packages/daemon/src/secrets.mjs && node --check packages/daemon/src/connectors/mcp-manager.mjs && node --check packages/dashboard/public/app.js
```

### Build

```text
> orchestra-local@0.1.0 build
> node --check bin/orca.mjs && node --check packages/daemon/src/server.mjs && node --check packages/daemon/src/core.mjs && node --check packages/daemon/src/errors.mjs && node --check packages/daemon/src/llm.mjs && node --check packages/daemon/src/runtime.mjs && node --check packages/daemon/src/agent-contract.mjs && node --check packages/daemon/src/intelligence.mjs && node --check packages/daemon/src/skill-files.mjs && node --check packages/daemon/src/workflow-engine.mjs && node --check packages/daemon/src/browser-automation.mjs && node --check packages/daemon/src/tool-registry.mjs && node --check packages/daemon/src/migrations.mjs && node --check packages/daemon/src/checkpoint-store.mjs && node --check packages/daemon/src/secrets.mjs && node --check packages/daemon/src/connectors/mcp-manager.mjs && node --check packages/dashboard/public/app.js
```

### Unit and integration test suite

```text
> orchestra-local@0.1.0 test
> node --test --test-concurrency=1

TAP version 13
# Subtest: built-in specialist profiles are distinct and satisfy the agent contract
ok 1 - built-in specialist profiles are distinct and satisfy the agent contract
  ---
  duration_ms: 2.101083
  type: 'test'
  ...
# Subtest: agent contracts reject unsafe limits and parse persisted JSON fields
ok 2 - agent contracts reject unsafe limits and parse persisted JSON fields
  ---
  duration_ms: 1.065625
  type: 'test'
  ...
# Subtest: routing dataset is deterministic and explicit that it does not execute a model
ok 3 - routing dataset is deterministic and explicit that it does not execute a model
  ---
  duration_ms: 8.299916
  type: 'test'
  ...
# Subtest: browser host policy rejects loopback and non-public address classes
ok 4 - browser host policy rejects loopback and non-public address classes
  ---
  duration_ms: 6.221458
  type: 'test'
  ...
# Subtest: browser reads controlled pages, isolates sessions, and restricts downloads
ok 5 - browser reads controlled pages, isolates sessions, and restricts downloads
  ---
  duration_ms: 2856.733291
  type: 'test'
  ...
# Subtest: resolver rebinding rejects a public-to-private DNS answer change
ok 6 - resolver rebinding rejects a public-to-private DNS answer change
  ---
  duration_ms: 0.292833
  type: 'test'
  ...
# Subtest: external website research navigates, extracts and records source evidence
ok 7 - external website research navigates, extracts and records source evidence # SKIP
  ---
  duration_ms: 0.064458
  type: 'test'
  ...
# Subtest: dashboard E2E creates browser sessions, executes tools, reviews approvals, and shows tool failures
ok 8 - dashboard E2E creates browser sessions, executes tools, reviews approvals, and shows tool failures
  ---
  duration_ms: 2974.172292
  type: 'test'
  ...
# (node:58882) ExperimentalWarning: SQLite is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: CLI help is available without credentials or daemon startup
ok 9 - CLI help is available without credentials or daemon startup
  ---
  duration_ms: 55.850625
  type: 'test'
  ...
# Subtest: CLI starts, reports and stops the local daemon
ok 10 - CLI starts, reports and stops the local daemon
  ---
  duration_ms: 2003.39625
  type: 'test'
  ...
# Subtest: CLI database check, backup, and stopped-daemon restore preserve migrated data
ok 11 - CLI database check, backup, and stopped-daemon restore preserve migrated data
  ---
  duration_ms: 242.05575
  type: 'test'
  ...
# Subtest: collaboration runtime runs three independent specialists in parallel and evaluates conditional branches
ok 12 - collaboration runtime runs three independent specialists in parallel and evaluates conditional branches
  ---
  duration_ms: 939.439458
  type: 'test'
  ...
# Subtest: delegation tool requests approved restricted child capabilities and persists the collaboration trace
ok 13 - delegation tool requests approved restricted child capabilities and persists the collaboration trace
  ---
  duration_ms: 735.338625
  type: 'test'
  ...
# Subtest: workflow approval rejects changed arguments and supports pause/resume
ok 14 - workflow approval rejects changed arguments and supports pause/resume
  ---
  duration_ms: 934.4475
  type: 'test'
  ...
# Subtest: failed read-only worker is retried within its profile limit
ok 15 - failed read-only worker is retried within its profile limit
  ---
  duration_ms: 783.999
  type: 'test'
  ...
# Subtest: cancelling a parent propagates to its active worker child
ok 16 - cancelling a parent propagates to its active worker child
  ---
  duration_ms: 665.726542
  type: 'test'
  ...
# Subtest: delegation cycle is rejected along the persisted agent path
ok 17 - delegation cycle is rejected along the persisted agent path
  ---
  duration_ms: 763.202875
  type: 'test'
  ...
# Subtest: shared token budget exhaustion stops orchestration with an explicit status
ok 18 - shared token budget exhaustion stops orchestration with an explicit status
  ---
  duration_ms: 668.087791
  type: 'test'
  ...
# Subtest: redacts credentials and email addresses recursively
ok 19 - redacts credentials and email addresses recursively
  ---
  duration_ms: 1.156708
  type: 'test'
  ...
# Subtest: policy forces approval for risky action following untrusted input
ok 20 - policy forces approval for risky action following untrusted input
  ---
  duration_ms: 0.572667
  type: 'test'
  ...
# Subtest: typed policy matrix covers every registered tool, mode, taint state, and risk
ok 21 - typed policy matrix covers every registered tool, mode, taint state, and risk
  ---
  duration_ms: 1.193625
  type: 'test'
  ...
# Subtest: policy configuration validates tier/tool/workspace overrides and applies them by specificity
ok 22 - policy configuration validates tier/tool/workspace overrides and applies them by specificity
  ---
  duration_ms: 1.0385
  type: 'test'
  ...
# Subtest: policy decision covers all action permissions, immutable argument identity, taint, and autonomy modes
ok 23 - policy decision covers all action permissions, immutable argument identity, taint, and autonomy modes
  ---
  duration_ms: 0.582083
  type: 'test'
  ...
# Subtest: approval argument hash is stable and changes with the reviewed content
ok 24 - approval argument hash is stable and changes with the reviewed content
  ---
  duration_ms: 0.128084
  type: 'test'
  ...
# Subtest: router selects relevant agent and bounded catalog tools
ok 25 - router selects relevant agent and bounded catalog tools
  ---
  duration_ms: 0.542917
  type: 'test'
  ...
# Subtest: untrusted content is marked at the context boundary
ok 26 - untrusted content is marked at the context boundary
  ---
  duration_ms: 0.12025
  type: 'test'
  ...
# Subtest: dashboard API requires login and CSRF token for mutations
ok 27 - dashboard API requires login and CSRF token for mutations
  ---
  duration_ms: 714.419333
  type: 'test'
  ...
# Subtest: generated dashboard password is stored with owner-only permissions
ok 28 - generated dashboard password is stored with owner-only permissions
  ---
  duration_ms: 655.742875
  type: 'test'
  ...
# Subtest: dashboard pages render live records and management actions persist
ok 29 - dashboard pages render live records and management actions persist
  ---
  duration_ms: 2218.26325
  type: 'test'
  ...
# Subtest: typed request errors have stable status, code, request ID, and remediation
ok 30 - typed request errors have stable status, code, request ID, and remediation
  ---
  duration_ms: 0.889708
  type: 'test'
  ...
# Subtest: internal error and cause details never escape public errors
ok 31 - internal error and cause details never escape public errors
  ---
  duration_ms: 0.320875
  type: 'test'
  ...
# (node:59018) ExperimentalWarning: SQLite is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: intelligence APIs expose truthful capabilities, require lifecycle review, protect memories, and reindex embeddings by model
ok 32 - intelligence APIs expose truthful capabilities, require lifecycle review, protect memories, and reindex embeddings by model
  ---
  duration_ms: 808.701583
  type: 'test'
  ...
# Subtest: task understanding recognizes tool needs, privacy, risk, and collaboration deterministically
ok 33 - task understanding recognizes tool needs, privacy, risk, and collaboration deterministically
  ---
  duration_ms: 3.56175
  type: 'test'
  ...
# Subtest: BM25 ranking is deterministic and capability discovery excludes unavailable implementations
ok 34 - BM25 ranking is deterministic and capability discovery excludes unavailable implementations
  ---
  duration_ms: 0.727917
  type: 'test'
  ...
# Subtest: hybrid routing filters missing capabilities and agent grants while reporting honest route details
ok 35 - hybrid routing filters missing capabilities and agent grants while reporting honest route details
  ---
  duration_ms: 2.783458
  type: 'test'
  ...
# Subtest: skill validation rejects unreviewed active imports and unavailable requirements
ok 36 - skill validation rejects unreviewed active imports and unavailable requirements
  ---
  duration_ms: 0.642542
  type: 'test'
  ...
# Subtest: memory ACL, expiry, BM25 search, embedding version validation, and context budget hold
ok 37 - memory ACL, expiry, BM25 search, embedding version validation, and context budget hold
  ---
  duration_ms: 1.244375
  type: 'test'
  ...
# Subtest: router evaluation returns reproducible classification and retrieval measures
ok 38 - router evaluation returns reproducible classification and retrieval measures
  ---
  duration_ms: 2.041875
  type: 'test'
  ...
# Subtest: provider endpoint validation permits loopback HTTP and blocks unsafe targets
ok 39 - provider endpoint validation permits loopback HTTP and blocks unsafe targets
  ---
  duration_ms: 4.403584
  type: 'test'
  ...
# Subtest: OpenAI-compatible adapter round-trips tools, usage, profile limits, and timeout
ok 40 - OpenAI-compatible adapter round-trips tools, usage, profile limits, and timeout
  ---
  duration_ms: 282.327125
  type: 'test'
  ...
# Subtest: ProviderManager applies profile settings and records runtime token usage
ok 41 - ProviderManager applies profile settings and records runtime token usage
  ---
  duration_ms: 10.911
  type: 'test'
  ...
# Subtest: native Ollama adapter discovers models, health, embeddings, streamed tools and usage
ok 42 - native Ollama adapter discovers models, health, embeddings, streamed tools and usage
  ---
  duration_ms: 17.9815
  type: 'test'
  ...
# Subtest: OpenAI-compatible streaming normalizes chunks, tool calls and usage
ok 43 - OpenAI-compatible streaming normalizes chunks, tool calls and usage
  ---
  duration_ms: 4.908208
  type: 'test'
  ...
# Subtest: model capability verification uses only a harmless probe and stores explicit results
ok 44 - model capability verification uses only a harmless probe and stores explicit results
  ---
  duration_ms: 7.340167
  type: 'test'
  ...
# (node:59097) ExperimentalWarning: SQLite is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: MCP stdio manager imports namespaced tools and enforces trust and agent grants
ok 45 - MCP stdio manager imports namespaced tools and enforces trust and agent grants
  ---
  duration_ms: 421.047459
  type: 'test'
  ...
# Subtest: MCP configuration rejects unsafe environment names and workspace escapes
ok 46 - MCP configuration rejects unsafe environment names and workspace escapes
  ---
  duration_ms: 16.708166
  type: 'test'
  ...
# Subtest: Streamable HTTP MCP transport connects, authenticates from the environment, and calls imported tools
ok 47 - Streamable HTTP MCP transport connects, authenticates from the environment, and calls imported tools
  ---
  duration_ms: 329.322833
  type: 'test'
  ...
# (node:59101) ExperimentalWarning: SQLite is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: schema migration upgrades the inline schema and is safe to run repeatedly
ok 48 - schema migration upgrades the inline schema and is safe to run repeatedly
  ---
  duration_ms: 21.9775
  type: 'test'
  ...
# Subtest: clean installation creates the complete baseline through transactional migrations
ok 49 - clean installation creates the complete baseline through transactional migrations
  ---
  duration_ms: 33.068542
  type: 'test'
  ...
# Subtest: failed migration rolls back schema changes and leaves its version unapplied
ok 50 - failed migration rolls back schema changes and leaves its version unapplied
  ---
  duration_ms: 4.148792
  type: 'test'
  ...
# Subtest: checkpoint state is authenticated, encrypted at rest, and survives reopening
ok 51 - checkpoint state is authenticated, encrypted at rest, and survives reopening
  ---
  duration_ms: 9.219917
  type: 'test'
  ...
# Subtest: website task plan selects only available workers and orders review after implementation
ok 52 - website task plan selects only available workers and orders review after implementation
  ---
  duration_ms: 1.730125
  type: 'test'
  ...
# Subtest: LLM plan validation rejects invented agents and dependency cycles
ok 53 - LLM plan validation rejects invented agents and dependency cycles
  ---
  duration_ms: 0.598291
  type: 'test'
  ...
# Subtest: planner computes dependency waves and rejects malformed or oversized dependency lists
ok 54 - planner computes dependency waves and rejects malformed or oversized dependency lists
  ---
  duration_ms: 0.291583
  type: 'test'
  ...
# Subtest: planner falls back to available general agent without inventing IDs
ok 55 - planner falls back to available general agent without inventing IDs
  ---
  duration_ms: 1.025459
  type: 'test'
  ...
# (node:59103) ExperimentalWarning: SQLite is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: agent runtime handles a scripted read-only tool call
ok 56 - agent runtime handles a scripted read-only tool call
  ---
  duration_ms: 13.808042
  type: 'test'
  ...
# Subtest: runtime audits a typed policy decision with tool risk and execution context
ok 57 - runtime audits a typed policy decision with tool risk and execution context
  ---
  duration_ms: 2.994083
  type: 'test'
  ...
# Subtest: runtime error events use sanitized taxonomy while model context receives the tool error
ok 58 - runtime error events use sanitized taxonomy while model context receives the tool error
  ---
  duration_ms: 2.753083
  type: 'test'
  ...
# Subtest: agent runtime pauses writes and rejects workspace traversal
ok 59 - agent runtime pauses writes and rejects workspace traversal
  ---
  duration_ms: 3.620292
  type: 'test'
  ...
# Subtest: shell command uses an argument array in a no-network sandbox and enforces timeout/output bounds
ok 60 - shell command uses an argument array in a no-network sandbox and enforces timeout/output bounds
  ---
  duration_ms: 19.035125
  type: 'test'
  ...
# Subtest: runtime applies per-workspace policy modes and denies before requesting approval
ok 61 - runtime applies per-workspace policy modes and denies before requesting approval
  ---
  duration_ms: 3.923833
  type: 'test'
  ...
# Subtest: an approved write resumes the same run and returns its result to the model
ok 62 - an approved write resumes the same run and returns its result to the model
  ---
  duration_ms: 2.946792
  type: 'test'
  ...
# Subtest: an encrypted checkpoint resumes an approved tool call in a fresh runtime
ok 63 - an encrypted checkpoint resumes an approved tool call in a fresh runtime
  ---
  duration_ms: 40.815
  type: 'test'
  ...
# Subtest: a denied checkpointed approval stays denied if the policy later changes to allow
ok 64 - a denied checkpointed approval stays denied if the policy later changes to allow
  ---
  duration_ms: 1.837625
  type: 'test'
  ...
# Subtest: filesystem search is bounded and exact edit rejects ambiguous matches
ok 65 - filesystem search is bounded and exact edit rejects ambiguous matches
  ---
  duration_ms: 2.816167
  type: 'test'
  ...
# Subtest: approved file edit replay recognizes the already-applied result without rewriting it
ok 66 - approved file edit replay recognizes the already-applied result without rewriting it
  ---
  duration_ms: 2.307375
  type: 'test'
  ...
# Subtest: git inspection uses argument arrays and returns bounded workspace output
ok 67 - git inspection uses argument arrays and returns bounded workspace output
  ---
  duration_ms: 70.760083
  type: 'test'
  ...
# Subtest: runtime returns cancelled when signal is already aborted
ok 68 - runtime returns cancelled when signal is already aborted
  ---
  duration_ms: 1.062667
  type: 'test'
  ...
# Subtest: tainted dependency context cannot trigger an automatic write
ok 69 - tainted dependency context cannot trigger an automatic write
  ---
  duration_ms: 2.615709
  type: 'test'
  ...
# Subtest: workers exchange scoped messages and shared blackboard values through runtime tools
ok 70 - workers exchange scoped messages and shared blackboard values through runtime tools
  ---
  duration_ms: 207.906917
  type: 'test'
  ...
# Subtest: blackboard enforces assigned-task scope and key ACLs with provenance history
ok 71 - blackboard enforces assigned-task scope and key ACLs with provenance history
  ---
  duration_ms: 1.61475
  type: 'test'
  ...
# Subtest: blackboard compare-and-set rejects stale versions instead of overwriting evidence
ok 72 - blackboard compare-and-set rejects stale versions instead of overwriting evidence
  ---
  duration_ms: 0.818125
  type: 'test'
  ...
# Subtest: parallel workers share a hard token reservation budget
ok 73 - parallel workers share a hard token reservation budget
  ---
  duration_ms: 0.566709
  type: 'test'
  ...
# Subtest: native OS credential vault stores, reads, rotates and deletes without argv secrets
ok 74 - native OS credential vault stores, reads, rotates and deletes without argv secrets # SKIP run through npm run verify to exercise OS vault
  ---
  duration_ms: 0.4725
  type: 'test'
  ...
# Subtest: darwin secret adapter keeps credentials off process arguments and round-trips
ok 75 - darwin secret adapter keeps credentials off process arguments and round-trips
  ---
  duration_ms: 1.137958
  type: 'test'
  ...
# Subtest: linux secret adapter keeps credentials off process arguments and round-trips
ok 76 - linux secret adapter keeps credentials off process arguments and round-trips
  ---
  duration_ms: 0.267083
  type: 'test'
  ...
# Subtest: win32 secret adapter keeps credentials off process arguments and round-trips
ok 77 - win32 secret adapter keeps credentials off process arguments and round-trips
  ---
  duration_ms: 0.391459
  type: 'test'
  ...
# Subtest: VS Code adapter delegates store, read, rotation and delete to SecretStorage
ok 78 - VS Code adapter delegates store, read, rotation and delete to SecretStorage
  ---
  duration_ms: 0.183708
  type: 'test'
  ...
# (node:59155) ExperimentalWarning: SQLite is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: local API protects data and binds approval to exact arguments
ok 79 - local API protects data and binds approval to exact arguments
  ---
  duration_ms: 2947.951541
  type: 'test'
  ...
# Subtest: pending approval survives a daemon restart and resumes the same worker turn
ok 80 - pending approval survives a daemon restart and resumes the same worker turn
  ---
  duration_ms: 3140.642
  type: 'test'
  ...
# Subtest: built-in registry exposes validated executable schemas and truthful availability
ok 81 - built-in registry exposes validated executable schemas and truthful availability
  ---
  duration_ms: 1.425875
  type: 'test'
  ...
# Subtest: registry validates implementation results against output schemas
ok 82 - registry validates implementation results against output schemas
  ---
  duration_ms: 1.248416
  type: 'test'
  ...
# Subtest: registry binds execution grants to policy and exact arguments
ok 83 - registry binds execution grants to policy and exact arguments
  ---
  duration_ms: 0.74975
  type: 'test'
  ...
# Subtest: registry execution grants are bound to the exact tool identity
ok 84 - registry execution grants are bound to the exact tool identity
  ---
  duration_ms: 0.39175
  type: 'test'
  ...
# Subtest: workflow definition validates DAG, contracts, capability/tool grants and bounded loops
ok 85 - workflow definition validates DAG, contracts, capability/tool grants and bounded loops
  ---
  duration_ms: 3.057917
  type: 'test'
  ...
# Subtest: workflow verification rejects agent text when explicit criteria fail
ok 86 - workflow verification rejects agent text when explicit criteria fail
  ---
  duration_ms: 1.423834
  type: 'test'
  ...
# Subtest: workflow transitions reject duplicate and illegal terminal operations
ok 87 - workflow transitions reject duplicate and illegal terminal operations
  ---
  duration_ms: 0.170292
  type: 'test'
  ...
# Subtest: templates mark unimplemented services unavailable instead of exposing executable claims
ok 88 - templates mark unimplemented services unavailable instead of exposing executable claims
  ---
  duration_ms: 0.561708
  type: 'test'
  ...
1..88
# tests 88
# suites 0
# pass 86
# fail 0
# cancelled 0
# skipped 2
# todo 0
# duration_ms 46870.851917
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
npm notice 541B .env.example
npm notice 7.5kB README.md
npm notice 12.4kB bin/orca.mjs
npm notice 2.1kB docs/API_REFERENCE.md
npm notice 14.7kB docs/ARCHITECTURE.md
npm notice 2.4kB docs/CLI_REFERENCE.md
npm notice 1.3kB docs/CLOUD_PROVIDER_GUIDE.md
npm notice 4.2kB docs/COLLABORATION.md
npm notice 2.6kB docs/CONFIGURATION.md
npm notice 3.6kB docs/CONNECTORS.md
npm notice 4.1kB docs/DASHBOARD.md
npm notice 1.5kB docs/DECISIONS.md
npm notice 11.1kB docs/DEPENDENCY_MAP.md
npm notice 3.1kB docs/EXAMPLES.md
npm notice 35.2kB docs/IMPLEMENTATION_ROADMAP.md
npm notice 11.3kB docs/IMPLEMENTATION_STATUS.md
npm notice 21.5kB docs/IMPLEMENTATION_TODO.md
npm notice 2.8kB docs/INSTALLATION.md
npm notice 5.4kB docs/INTELLIGENCE.md
npm notice 5.4kB docs/KNOWN_LIMITS.md
npm notice 423B docs/LIFECYCLE.md
npm notice 1.4kB docs/LOCAL_MODEL_GUIDE.md
npm notice 45.5kB docs/MASTER_TECHNICAL_AUDIT.md
npm notice 6.2kB docs/PHASE8_SECURITY_GOVERNANCE.md
npm notice 5.5kB docs/PHASE10_ENGINEERING_REPORT.md
npm notice 5.9kB docs/QUALITY_ENGINEERING.md
npm notice 2.1kB docs/RELEASE.md
npm notice 34.3kB docs/REPOSITORY_AUDIT.md
npm notice 8.6kB docs/RESEARCH.md
npm notice 791B docs/ROUTER.md
npm notice 25.2kB docs/SECURITY_AUDIT.md
npm notice 5.3kB docs/SECURITY.md
npm notice 642B docs/SKILLS.md
npm notice 13.6kB docs/TEST_COVERAGE_AUDIT.md
npm notice 2.1kB docs/TROUBLESHOOTING.md
npm notice 412B docs/UPDATES.md
npm notice 51.4kB docs/VERIFICATION_REPORT.md
npm notice 8.3kB docs/WORKFLOWS.md
npm notice 2.8kB package.json
npm notice 754B packages/daemon/skills/bundled/code-review/SKILL.md
npm notice 770B packages/daemon/skills/bundled/technical-research/SKILL.md
npm notice 16.6kB packages/daemon/src/agent-contract.mjs
npm notice 43.6kB packages/daemon/src/browser-automation.mjs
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
npm notice 162.0kB packages/daemon/src/server.mjs
npm notice 2.0kB packages/daemon/src/skill-files.mjs
npm notice 17.1kB packages/daemon/src/tool-registry.mjs
npm notice 15.8kB packages/daemon/src/workflow-engine.mjs
npm notice 81.1kB packages/dashboard/public/app.js
npm notice 3.6kB packages/dashboard/public/index.html
npm notice 16.7kB packages/dashboard/public/style.css
npm notice 3.3kB scripts/evaluate-routing.mjs
npm notice 968B scripts/lint.mjs
npm notice 3.4kB scripts/performance.mjs
npm notice 896B scripts/setup-linux.sh
npm notice 878B scripts/setup-macos.sh
npm notice 890B scripts/setup-windows.ps1
npm notice 6.0kB scripts/verify.mjs
npm notice Tarball Details
npm notice name: orchestra-local
npm notice version: 0.1.0
npm notice filename: orchestra-local-0.1.0.tgz
npm notice package size: 267.4 kB
npm notice unpacked size: 935.8 kB
npm notice shasum: b48986ef31f26d8ce9ba17bfb0dd0492045014e0
npm notice integrity: sha512-xj4A8ZsNRo/7+[...]KmPrxyyhx8Mtw==
npm notice total files: 67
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
      "duration_ms": 11.316,
      "ops_per_second": 441852,
      "note": "In-process buildPlan; not daemon startup or persisted workflow execution."
    },
    "sqlite_message_insert": {
      "operations": 5000,
      "duration_ms": 4.509,
      "ops_per_second": 1108945,
      "note": "In-memory SQLite; excludes disk contention and daemon event delivery."
    },
    "sqlite_message_read": {
      "operations": 5000,
      "duration_ms": 3.804,
      "ops_per_second": 1314492,
      "note": "In-memory SQLite primary-key reads."
    },
    "sqlite_blackboard_upsert": {
      "operations": 5000,
      "duration_ms": 6.249,
      "ops_per_second": 800080,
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
(node:59309) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
```

### Native darwin secret-store integration

```text
TAP version 13
# Subtest: native OS credential vault stores, reads, rotates and deletes without argv secrets
ok 1 - native OS credential vault stores, reads, rotates and deletes without argv secrets
  ---
  duration_ms: 656.0755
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
# duration_ms 730.654208
```

### Implementation requirements audit

```text
38 tracked implementation requirements remain open; 20 are closed.
```

