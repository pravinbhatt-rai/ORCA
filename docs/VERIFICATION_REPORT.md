# Verification report

Run date: 2026-12-30T15:05:06.265Z

| Check | Result |
|---|---|
| Build | PASS |
| Runtime, security, and HTTP integration tests | PASS |
| Native darwin secret-store integration | PASS |
| Implementation requirements audit | FAIL |

## Command output

### Build

```text
> orchestra-local@0.1.0 build
> node --check packages/daemon/src/server.mjs && node --check packages/daemon/src/core.mjs && node --check packages/daemon/src/errors.mjs && node --check packages/daemon/src/llm.mjs && node --check packages/daemon/src/runtime.mjs && node --check packages/daemon/src/agent-contract.mjs && node --check packages/daemon/src/intelligence.mjs && node --check packages/daemon/src/skill-files.mjs && node --check packages/daemon/src/workflow-engine.mjs && node --check packages/daemon/src/browser-automation.mjs && node --check packages/daemon/src/tool-registry.mjs && node --check packages/daemon/src/migrations.mjs && node --check packages/daemon/src/checkpoint-store.mjs && node --check packages/daemon/src/secrets.mjs && node --check packages/daemon/src/connectors/mcp-manager.mjs && node --check packages/dashboard/public/app.js
```

### Runtime, security, and HTTP integration tests

```text
> orchestra-local@0.1.0 test
> node --test

TAP version 13
# Subtest: built-in specialist profiles are distinct and satisfy the agent contract
ok 1 - built-in specialist profiles are distinct and satisfy the agent contract
  ---
  duration_ms: 2.441542
  type: 'test'
  ...
# Subtest: agent contracts reject unsafe limits and parse persisted JSON fields
ok 2 - agent contracts reject unsafe limits and parse persisted JSON fields
  ---
  duration_ms: 1.3175
  type: 'test'
  ...
# Subtest: browser host policy rejects loopback and non-public address classes
ok 3 - browser host policy rejects loopback and non-public address classes
  ---
  duration_ms: 9.240959
  type: 'test'
  ...
# Subtest: browser reads controlled pages, isolates sessions, and restricts downloads
ok 4 - browser reads controlled pages, isolates sessions, and restricts downloads
  ---
  duration_ms: 2947.133583
  type: 'test'
  ...
# Subtest: resolver rebinding rejects a public-to-private DNS answer change
ok 5 - resolver rebinding rejects a public-to-private DNS answer change
  ---
  duration_ms: 0.383083
  type: 'test'
  ...
# Subtest: external website research navigates, extracts and records source evidence
ok 6 - external website research navigates, extracts and records source evidence # SKIP
  ---
  duration_ms: 0.086625
  type: 'test'
  ...
# Subtest: dashboard E2E creates browser sessions, executes tools, reviews approvals, and shows tool failures
ok 7 - dashboard E2E creates browser sessions, executes tools, reviews approvals, and shows tool failures
  ---
  duration_ms: 3130.506542
  type: 'test'
  ...
# Subtest: collaboration runtime runs three independent specialists in parallel and evaluates conditional branches
ok 8 - collaboration runtime runs three independent specialists in parallel and evaluates conditional branches
  ---
  duration_ms: 1494.724041
  type: 'test'
  ...
# Subtest: delegation tool requests approved restricted child capabilities and persists the collaboration trace
ok 9 - delegation tool requests approved restricted child capabilities and persists the collaboration trace
  ---
  duration_ms: 1058.317959
  type: 'test'
  ...
# Subtest: workflow approval rejects changed arguments and supports pause/resume
ok 10 - workflow approval rejects changed arguments and supports pause/resume
  ---
  duration_ms: 1145.5935
  type: 'test'
  ...
# Subtest: failed read-only worker is retried within its profile limit
ok 11 - failed read-only worker is retried within its profile limit
  ---
  duration_ms: 717.707333
  type: 'test'
  ...
# Subtest: cancelling a parent propagates to its active worker child
ok 12 - cancelling a parent propagates to its active worker child
  ---
  duration_ms: 555.158125
  type: 'test'
  ...
# Subtest: delegation cycle is rejected along the persisted agent path
ok 13 - delegation cycle is rejected along the persisted agent path
  ---
  duration_ms: 662.397542
  type: 'test'
  ...
# Subtest: shared token budget exhaustion stops orchestration with an explicit status
ok 14 - shared token budget exhaustion stops orchestration with an explicit status
  ---
  duration_ms: 573.488375
  type: 'test'
  ...
# Subtest: redacts credentials and email addresses recursively
ok 15 - redacts credentials and email addresses recursively
  ---
  duration_ms: 1.175042
  type: 'test'
  ...
# Subtest: policy forces approval for risky action following untrusted input
ok 16 - policy forces approval for risky action following untrusted input
  ---
  duration_ms: 0.346042
  type: 'test'
  ...
# Subtest: typed policy matrix covers every registered tool, mode, taint state, and risk
ok 17 - typed policy matrix covers every registered tool, mode, taint state, and risk
  ---
  duration_ms: 0.582916
  type: 'test'
  ...
# Subtest: policy configuration validates tier/tool/workspace overrides and applies them by specificity
ok 18 - policy configuration validates tier/tool/workspace overrides and applies them by specificity
  ---
  duration_ms: 1.065666
  type: 'test'
  ...
# Subtest: approval argument hash is stable and changes with the reviewed content
ok 19 - approval argument hash is stable and changes with the reviewed content
  ---
  duration_ms: 0.453625
  type: 'test'
  ...
# Subtest: router selects relevant agent and bounded catalog tools
ok 20 - router selects relevant agent and bounded catalog tools
  ---
  duration_ms: 0.556834
  type: 'test'
  ...
# Subtest: untrusted content is marked at the context boundary
ok 21 - untrusted content is marked at the context boundary
  ---
  duration_ms: 0.118584
  type: 'test'
  ...
# Subtest: typed request errors have stable status, code, request ID, and remediation
ok 22 - typed request errors have stable status, code, request ID, and remediation
  ---
  duration_ms: 0.990542
  type: 'test'
  ...
# Subtest: internal error and cause details never escape public errors
ok 23 - internal error and cause details never escape public errors
  ---
  duration_ms: 0.391667
  type: 'test'
  ...
# Subtest: intelligence APIs expose truthful capabilities, require lifecycle review, protect memories, and reindex embeddings by model
ok 24 - intelligence APIs expose truthful capabilities, require lifecycle review, protect memories, and reindex embeddings by model
  ---
  duration_ms: 1488.457958
  type: 'test'
  ...
# Subtest: task understanding recognizes tool needs, privacy, risk, and collaboration deterministically
ok 25 - task understanding recognizes tool needs, privacy, risk, and collaboration deterministically
  ---
  duration_ms: 4.772875
  type: 'test'
  ...
# Subtest: BM25 ranking is deterministic and capability discovery excludes unavailable implementations
ok 26 - BM25 ranking is deterministic and capability discovery excludes unavailable implementations
  ---
  duration_ms: 0.86975
  type: 'test'
  ...
# Subtest: hybrid routing filters missing capabilities and agent grants while reporting honest route details
ok 27 - hybrid routing filters missing capabilities and agent grants while reporting honest route details
  ---
  duration_ms: 2.953834
  type: 'test'
  ...
# Subtest: skill validation rejects unreviewed active imports and unavailable requirements
ok 28 - skill validation rejects unreviewed active imports and unavailable requirements
  ---
  duration_ms: 0.8955
  type: 'test'
  ...
# Subtest: memory ACL, expiry, BM25 search, embedding version validation, and context budget hold
ok 29 - memory ACL, expiry, BM25 search, embedding version validation, and context budget hold
  ---
  duration_ms: 1.626125
  type: 'test'
  ...
# Subtest: router evaluation returns reproducible classification and retrieval measures
ok 30 - router evaluation returns reproducible classification and retrieval measures
  ---
  duration_ms: 1.814458
  type: 'test'
  ...
# Subtest: provider endpoint validation permits loopback HTTP and blocks unsafe targets
ok 31 - provider endpoint validation permits loopback HTTP and blocks unsafe targets
  ---
  duration_ms: 5.520333
  type: 'test'
  ...
# Subtest: OpenAI-compatible adapter round-trips tools, usage, profile limits, and timeout
ok 32 - OpenAI-compatible adapter round-trips tools, usage, profile limits, and timeout
  ---
  duration_ms: 292.254333
  type: 'test'
  ...
# Subtest: ProviderManager applies profile settings and records runtime token usage
ok 33 - ProviderManager applies profile settings and records runtime token usage
  ---
  duration_ms: 8.851792
  type: 'test'
  ...
# Subtest: native Ollama adapter discovers models, health, embeddings, streamed tools and usage
ok 34 - native Ollama adapter discovers models, health, embeddings, streamed tools and usage
  ---
  duration_ms: 27.737083
  type: 'test'
  ...
# Subtest: OpenAI-compatible streaming normalizes chunks, tool calls and usage
ok 35 - OpenAI-compatible streaming normalizes chunks, tool calls and usage
  ---
  duration_ms: 9.725458
  type: 'test'
  ...
# Subtest: model capability verification uses only a harmless probe and stores explicit results
ok 36 - model capability verification uses only a harmless probe and stores explicit results
  ---
  duration_ms: 17.527208
  type: 'test'
  ...
# (node:76417) ExperimentalWarning: SQLite is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: MCP stdio manager imports namespaced tools and enforces trust and agent grants
ok 37 - MCP stdio manager imports namespaced tools and enforces trust and agent grants
  ---
  duration_ms: 787.4055
  type: 'test'
  ...
# Subtest: MCP configuration rejects unsafe environment names and workspace escapes
ok 38 - MCP configuration rejects unsafe environment names and workspace escapes
  ---
  duration_ms: 33.999542
  type: 'test'
  ...
# Subtest: Streamable HTTP MCP transport connects, authenticates from the environment, and calls imported tools
ok 39 - Streamable HTTP MCP transport connects, authenticates from the environment, and calls imported tools
  ---
  duration_ms: 639.387792
  type: 'test'
  ...
# (node:76418) ExperimentalWarning: SQLite is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: schema migration upgrades the inline schema and is safe to run repeatedly
ok 40 - schema migration upgrades the inline schema and is safe to run repeatedly
  ---
  duration_ms: 35.806958
  type: 'test'
  ...
# Subtest: clean installation creates the complete baseline through transactional migrations
ok 41 - clean installation creates the complete baseline through transactional migrations
  ---
  duration_ms: 54.79225
  type: 'test'
  ...
# Subtest: failed migration rolls back schema changes and leaves its version unapplied
ok 42 - failed migration rolls back schema changes and leaves its version unapplied
  ---
  duration_ms: 7.588292
  type: 'test'
  ...
# Subtest: checkpoint state is authenticated, encrypted at rest, and survives reopening
ok 43 - checkpoint state is authenticated, encrypted at rest, and survives reopening
  ---
  duration_ms: 39.301167
  type: 'test'
  ...
# Subtest: website task plan selects only available workers and orders review after implementation
ok 44 - website task plan selects only available workers and orders review after implementation
  ---
  duration_ms: 4.760458
  type: 'test'
  ...
# Subtest: LLM plan validation rejects invented agents and dependency cycles
ok 45 - LLM plan validation rejects invented agents and dependency cycles
  ---
  duration_ms: 0.756458
  type: 'test'
  ...
# Subtest: planner computes dependency waves and rejects malformed or oversized dependency lists
ok 46 - planner computes dependency waves and rejects malformed or oversized dependency lists
  ---
  duration_ms: 0.4095
  type: 'test'
  ...
# Subtest: planner falls back to available general agent without inventing IDs
ok 47 - planner falls back to available general agent without inventing IDs
  ---
  duration_ms: 5.18625
  type: 'test'
  ...
# (node:76422) ExperimentalWarning: SQLite is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: agent runtime handles a scripted read-only tool call
ok 48 - agent runtime handles a scripted read-only tool call
  ---
  duration_ms: 60.348292
  type: 'test'
  ...
# Subtest: runtime audits a typed policy decision with tool risk and execution context
ok 49 - runtime audits a typed policy decision with tool risk and execution context
  ---
  duration_ms: 4.643416
  type: 'test'
  ...
# Subtest: runtime error events use sanitized taxonomy while model context receives the tool error
ok 50 - runtime error events use sanitized taxonomy while model context receives the tool error
  ---
  duration_ms: 3.903125
  type: 'test'
  ...
# Subtest: agent runtime pauses writes and rejects workspace traversal
ok 51 - agent runtime pauses writes and rejects workspace traversal
  ---
  duration_ms: 4.792458
  type: 'test'
  ...
# Subtest: shell command uses an argument array in a no-network sandbox and enforces timeout/output bounds
ok 52 - shell command uses an argument array in a no-network sandbox and enforces timeout/output bounds
  ---
  duration_ms: 333.721334
  type: 'test'
  ...
# Subtest: runtime applies per-workspace policy modes and denies before requesting approval
ok 53 - runtime applies per-workspace policy modes and denies before requesting approval
  ---
  duration_ms: 5.338417
  type: 'test'
  ...
# Subtest: an approved write resumes the same run and returns its result to the model
ok 54 - an approved write resumes the same run and returns its result to the model
  ---
  duration_ms: 6.690542
  type: 'test'
  ...
# Subtest: an encrypted checkpoint resumes an approved tool call in a fresh runtime
ok 55 - an encrypted checkpoint resumes an approved tool call in a fresh runtime
  ---
  duration_ms: 60.07225
  type: 'test'
  ...
# Subtest: a denied checkpointed approval stays denied if the policy later changes to allow
ok 56 - a denied checkpointed approval stays denied if the policy later changes to allow
  ---
  duration_ms: 3.71075
  type: 'test'
  ...
# Subtest: filesystem search is bounded and exact edit rejects ambiguous matches
ok 57 - filesystem search is bounded and exact edit rejects ambiguous matches
  ---
  duration_ms: 4.027125
  type: 'test'
  ...
# Subtest: approved file edit replay recognizes the already-applied result without rewriting it
ok 58 - approved file edit replay recognizes the already-applied result without rewriting it
  ---
  duration_ms: 4.6165
  type: 'test'
  ...
# Subtest: git inspection uses argument arrays and returns bounded workspace output
ok 59 - git inspection uses argument arrays and returns bounded workspace output
  ---
  duration_ms: 166.810375
  type: 'test'
  ...
# Subtest: runtime returns cancelled when signal is already aborted
ok 60 - runtime returns cancelled when signal is already aborted
  ---
  duration_ms: 1.045583
  type: 'test'
  ...
# Subtest: tainted dependency context cannot trigger an automatic write
ok 61 - tainted dependency context cannot trigger an automatic write
  ---
  duration_ms: 3.294333
  type: 'test'
  ...
# Subtest: workers exchange scoped messages and shared blackboard values through runtime tools
ok 62 - workers exchange scoped messages and shared blackboard values through runtime tools
  ---
  duration_ms: 208.429334
  type: 'test'
  ...
# Subtest: blackboard enforces assigned-task scope and key ACLs with provenance history
ok 63 - blackboard enforces assigned-task scope and key ACLs with provenance history
  ---
  duration_ms: 2.200333
  type: 'test'
  ...
# Subtest: blackboard compare-and-set rejects stale versions instead of overwriting evidence
ok 64 - blackboard compare-and-set rejects stale versions instead of overwriting evidence
  ---
  duration_ms: 1.915375
  type: 'test'
  ...
# Subtest: parallel workers share a hard token reservation budget
ok 65 - parallel workers share a hard token reservation budget
  ---
  duration_ms: 0.664334
  type: 'test'
  ...
# Subtest: native OS credential vault stores, reads, rotates and deletes without argv secrets
ok 66 - native OS credential vault stores, reads, rotates and deletes without argv secrets # SKIP run through npm run verify to exercise OS vault
  ---
  duration_ms: 0.656333
  type: 'test'
  ...
# Subtest: darwin secret adapter keeps credentials off process arguments and round-trips
ok 67 - darwin secret adapter keeps credentials off process arguments and round-trips
  ---
  duration_ms: 1.758
  type: 'test'
  ...
# Subtest: linux secret adapter keeps credentials off process arguments and round-trips
ok 68 - linux secret adapter keeps credentials off process arguments and round-trips
  ---
  duration_ms: 0.402542
  type: 'test'
  ...
# Subtest: win32 secret adapter keeps credentials off process arguments and round-trips
ok 69 - win32 secret adapter keeps credentials off process arguments and round-trips
  ---
  duration_ms: 0.59275
  type: 'test'
  ...
# Subtest: VS Code adapter delegates store, read, rotation and delete to SecretStorage
ok 70 - VS Code adapter delegates store, read, rotation and delete to SecretStorage
  ---
  duration_ms: 0.295459
  type: 'test'
  ...
# (node:76429) ExperimentalWarning: SQLite is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: local API protects data and binds approval to exact arguments
ok 71 - local API protects data and binds approval to exact arguments
  ---
  duration_ms: 3421.78925
  type: 'test'
  ...
# Subtest: pending approval survives a daemon restart and resumes the same worker turn
ok 72 - pending approval survives a daemon restart and resumes the same worker turn
  ---
  duration_ms: 2757.095375
  type: 'test'
  ...
# Subtest: built-in registry exposes validated executable schemas and truthful availability
ok 73 - built-in registry exposes validated executable schemas and truthful availability
  ---
  duration_ms: 1.925375
  type: 'test'
  ...
# Subtest: registry validates implementation results against output schemas
ok 74 - registry validates implementation results against output schemas
  ---
  duration_ms: 1.120584
  type: 'test'
  ...
# Subtest: registry binds execution grants to policy and exact arguments
ok 75 - registry binds execution grants to policy and exact arguments
  ---
  duration_ms: 1.027833
  type: 'test'
  ...
# Subtest: registry execution grants are bound to the exact tool identity
ok 76 - registry execution grants are bound to the exact tool identity
  ---
  duration_ms: 0.703667
  type: 'test'
  ...
# Subtest: workflow definition validates DAG, contracts, capability/tool grants and bounded loops
ok 77 - workflow definition validates DAG, contracts, capability/tool grants and bounded loops
  ---
  duration_ms: 4.463291
  type: 'test'
  ...
# Subtest: workflow verification rejects agent text when explicit criteria fail
ok 78 - workflow verification rejects agent text when explicit criteria fail
  ---
  duration_ms: 1.785041
  type: 'test'
  ...
# Subtest: workflow transitions reject duplicate and illegal terminal operations
ok 79 - workflow transitions reject duplicate and illegal terminal operations
  ---
  duration_ms: 0.216625
  type: 'test'
  ...
# Subtest: templates mark unimplemented services unavailable instead of exposing executable claims
ok 80 - templates mark unimplemented services unavailable instead of exposing executable claims
  ---
  duration_ms: 0.724292
  type: 'test'
  ...
1..80
# tests 80
# suites 0
# pass 78
# fail 0
# cancelled 0
# skipped 2
# todo 0
# duration_ms 8744.362667
```

### Native darwin secret-store integration

```text
TAP version 13
# Subtest: native OS credential vault stores, reads, rotates and deletes without argv secrets
ok 1 - native OS credential vault stores, reads, rotates and deletes without argv secrets
  ---
  duration_ms: 663.604959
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
# duration_ms 730.72675
```

### Implementation requirements audit

```text
38 tracked implementation requirements remain open; 20 are closed.
OPEN: Cross-platform secret storage: native adapters now use macOS Security.framework (Swift helper with the value on stdin), Linux Secret Service (`secret-tool` stdin), and Windows Credential Manager (`CredWrite` through PowerShell with JSON on stdin); a VS Code `SecretStorage` adapter is provided. Mock adapter tests cover store/read/rotate/delete and prove credentials are absent from argv; `npm run verify` performs a real macOS Keychain round trip on this host. Still needs real Linux/Windows vault runs, extension-host wiring to `SecretStorage`, and end-to-end leak scans across DB/log/crash/export/process snapshots.
OPEN: Provider profile security/configuration: profile create/edit/enable/default/test/delete UI and API now round-trip timeout, token and temperature settings; keys expose only a masked suffix; provider-test latency/error and runtime token usage persist. HTTPS/loopback URL validation rejects private IP literals and private DNS answers; adapters enforce bounded request timeouts. Unit/HTTP tests cover endpoint rejection, fake protocol/tool round-trip, timeout, profile settings, key rotation/masking/leak scans on macOS, safe error state, and a selected-profile run. Still needs DNS-rebinding protections, normal-run latency/error health state, and native vault profile/leak tests on Linux/Windows.
OPEN: Shell sandbox: macOS sandbox-exec and Linux bubblewrap runners deny network access and restrict writes to the workspace; execution uses argument arrays and enforces approval, a 10-second ceiling, cancellation, and a 256 KB output bound. Shell strings (`sh -c`) and obvious destructive commands (`rm`, disk tools, destructive Git/find forms) are rejected before launch. macOS tests cover argv separation, denied loopback networking, timeout, cancellation, destructive-command rejection, and an explicit 300 KB output-cap fixture. Still needs verified Linux coverage, CPU/memory limits, and workspace/sandbox escape fixtures.
OPEN: Error taxonomy: added typed `OrchestraError` subclasses and shared error serialization. Every HTTP error response now uses the same code/requestId/message/suggestion envelope; unhandled 5xx details and causes are hidden. Malformed JSON, oversized bodies, auth/CSRF, not-found, conflict, host rejection, and provider failures have HTTP fixtures. Runtime/SSE error events and orchestration recovery audits use sanitized public errors while tool details remain available inside the model loop. Still needs an exhaustive route/status inventory, end-to-end fixture for every typed class, and broader failure injection across provider/runtime/SSE boundaries.
OPEN: Verification gates: make `npm run verify` report every implemented suite as PASS/FAIL and environment-dependent integrations as explicit SKIP; missing required implementation must fail the gate. Acceptance: clean checkout verification plus injected failing Python/browser/security check.
OPEN: Local orchestration canvas and saved workflows (user brief, 2026-11-19): landing canvas renders active parent/worker cards, SVG dependency edges and readable dependency links, provider/tools/messages and workspace file artifacts in a hover inspector, actual runtime provider/model, per-agent and per-run provider selection, direct agent assignment, and multi-step workflow create/edit/save/reopen/run controls. Active canvas runs subscribe to named SSE events and refresh on updates with a 12-second polling fallback; subscriptions close on completion/navigation/logout. Server tests persist/edit/run a two-step workflow, prove per-agent/per-task profiles reach fake-provider workers, prove run-level provider override reaches planner and workers, confirm automatic research routes to a DeepSeek-named profile and exposes the actual model, and confirm an approved file write appears as a canvas artifact. Manual browser smoke created/reopened/edited a multi-step flow. Still required: plugin/connector attribution, repeatable browser E2E covering edge/artifact rendering, SSE refresh and manual/automatic Claude/DeepSeek/OpenAI-compatible workflows.
OPEN: Provider gateway / local inference: deterministic mock, Anthropic, OpenAI-compatible and native Ollama adapters now exist. Ollama native version/tags/show/chat/embed/ps, streamed tool chat, JSON mode, keep-alive, usage and model discovery have fake-server coverage; OpenAI-compatible SSE and `/models` discovery also have fixtures. Migration 12 persists discovery and capability results; Settings refreshes and displays models, supports verification, and local-only blocks cloud execution/test/discovery/verification. Harmless model verification covers basic text, JSON, tool call/round trip, streaming, pre-aborted cancellation signal, usage, and explicitly skipped long context/error probes. A live `gemma3:4b` smoke passed text/JSON/stream/usage and correctly failed tool calling based on Ollama capability metadata. Remaining: in-flight cancellation, retries, exact error taxonomy, error fixture, explicit optional Ollama skip/pass reporting in `npm run verify`, complete metadata and cached usage, per-profile context/concurrency/capability config enforcement, provider-protocol-specific Anthropic tests. Acceptance: verified agentic local model completes an entire tool task; models failing tool verification cannot be assigned as agentic; local-only test and run requests make zero remote calls.
OPEN: Provider family coverage: implement provider-specific OpenAI, Gemini through official Google Gen AI SDK, DeepSeek, Mistral, Groq, OpenRouter, Together, Fireworks, Cerebras and xAI discovery/configuration/error handling. Compatible transport may be shared, but protocols/capabilities must be independently tested. Acceptance: fake-server fixtures for every used protocol; no cloud profile enabled or represented as tested by default.
OPEN: Dynamic model catalog and verification: persist discovered records, preserve usage history, support manual registration/removal/disabling, and run non-destructive basic-text/JSON/tool-roundtrip/stream/cancellation/usage/error tests per model. Do not mark tools verified after only a chat success. Acceptance: stored results prevent unverified tool models from automatic agentic assignment and malformed/unavailable models are reported truthfully.
OPEN: Complete provider settings UI: profile CRUD/default/test and usage display exist; Ollama native profile and model refresh exist; local-only toggle persists and its restriction is integration-tested. Remaining: browse/edit catalog metadata, model capability badges/results, agent-specific model selection (current assignment is profile-level), local setup guide polish, normal-run latency/error health, DNS-rebinding protections, and full native-vault leak scans on Linux/Windows. Acceptance: UI round-trips all supported persisted fields and model choice reaches actual request.
OPEN: Agent-initiated delegation: `agent.delegate` now creates persisted children after exact-argument approval, intersects source/target/requested capabilities, and enforces depth, cycles, duplicate tasks, shared token/step budget and cancellation. Read-only retry is bounded and integration-tested. Remaining: nested concurrency/restart stress; cost ceiling depends on provider-reported cost.
OPEN: Durable message delivery: message acknowledgements now retain unacknowledged delivery for retry (at-least-once), are run-scoped and ordered. Runtime tests cover acknowledgement and redelivery. Concurrent-worker/restart delivery stress and explicit idempotency fixtures remain open.
OPEN: Blackboard policy: key-level read/write ACL, versioned provenance history, assigned-task namespaces, and expected-version compare-and-set are enforced. Stale writes return conflict; worker result entries retain provenance. Runtime/HTTP tests verify ACL and stale-write behavior. Browser E2E, concurrent conflict stress, and ACL isolation across worker restarts remain open.
OPEN: Catalog scale: seed and validate at least 100 distinct agent profiles and 200 distinct skill definitions with metadata, permissions, examples, duplicate ceiling, and provenance. Acceptance: loaders reject malformed/duplicate entries and router retrieval returns the right profile under benchmark corpus.
OPEN: Two-stage router: family/category selection then bounded agent/tool/skill selection, with measured BM25 or trained-model fallback and routing log. Acceptance: golden corpus meets documented precision/recall/latency, unknown task falls back safely, and inactive capabilities are clamped.
OPEN: OAuth/PKCE connector foundation and Gmail: state/verifier callback, least-privilege scopes, refresh/revoke, secure tokens, search/read/draft and approval-gated send. Acceptance: fake OAuth/Gmail server covers CSRF/state, exchange, refresh, revoke, tainted email text, and exact send approval.
OPEN: MCP and connector ecosystem: stdio and Streamable HTTP server CRUD, explicit trust/enablement, connection tests, discovery/refresh, central registry dispatch, tool-level agent/workspace/session allow/deny grants, revocation, risk/action metadata, audit hashes, taint wrapping, bounded calls, cancellation, process close monitoring, reconnect scheduling, and dashboard management are implemented. API integration exercises a granted tool through the actual runtime and confirms disconnected tools become unavailable. Fake stdio/HTTP tests cover discovery, auth-env setup, policy denial, scoped access, revocation, cancellation, status, refresh and removal. Migration 13 stores tool schemas/provenance/availability and generic connector capability metadata. Still open: deterministic successful reconnect-after-failure, collision and malformed-schema fixtures, full connector interface/lifecycle, native OAuth and API-key adapters, supported service connectors, OAuth state/PKCE/refresh/revoke, recent activity UI and comprehensive secret leakage tests. Do not claim GitHub/Gmail/Drive/Calendar/Slack/Discord/Notion support without native implementation or a specifically verified MCP server.
OPEN: VS Code extension: real extension package, daemon RPC, chat/run view, approvals, workspace restriction, and SecretStorage. Acceptance: package VSIX and run `@vscode/test-electron` activation/chat/approval/workspace tests.
OPEN: Dashboard completion: full edge graph, agent details, approval resume, artifact list/diff and message/blackboard history. Acceptance: browser scenario verifies all controls against persisted server state.
OPEN: Event stream recovery: SSE now emits IDs, accepts `Last-Event-ID`/`after`, replays strictly after the cursor in SQLite insertion order, buffers events during replay to avoid the subscribe/replay race, and removes listeners on response close. Reconnect replay is HTTP-tested. Retention policy, slow-client backpressure, multi-client stress and bounded event storage remain open.
OPEN: Server-side collection filters/cursors: query filters, stable cursor pagination, bounded totals and indexes. Acceptance: large fixture verifies no duplicates/omissions while paging and filtering.
OPEN: End-to-end scenario suite: run a portfolio/e-commerce request through planning, worker handoff, actual workspace artifact, tests, review, approval and dashboard result. Acceptance: Playwright asserts artifacts and persisted timeline, not just labels.
OPEN: Desktop tools: platform accessibility snapshot/actions through explicit app allowlist and permission handling. Acceptance: fake desktop CLI covers snapshot/click/stale element/redaction and environment-gated real smoke.
OPEN: Calendar/Drive/GitHub/Slack connectors: reuse connector grants and approval policy, with fake service fixtures. Acceptance: each connector supports least-privilege read and exact reviewed writes/revocation.
OPEN: Lifecycle manager: evidence-backed proposals that mutate versioned agent/skill/tool library only on approval. Acceptance: approve/reject/snooze changes real state reversibly and emits audit evidence.
OPEN: Skill Forge: draft, validate schema/permissions/secrets/duplicates, sandbox examples, route evaluation and human review. Acceptance: invalid permission, secret, duplicate, and router regression fixtures are rejected.
OPEN: Agent/skill version history and rollback: immutable versions, diffs, runtime/catalog hash restoration. Acceptance: edit, view diff, roll back, and verify router/runtime return to prior version.
OPEN: Janitor: usage/evidence-based stale proposal generation with protected pinned/bundled/dependent records. Acceptance: synthetic history proposes only eligible records and cannot remove protected records.
OPEN: Accessibility: semantic structure, keyboard/focus behavior, contrast and screen reader labels. Acceptance: axe has zero critical violations and keyboard-only E2E passes core workflows.
OPEN: Performance at scale: seed 150 agents, 400 skills, 80 tools, and 20,000 runs; virtualize lists and measure retrieval. Acceptance: first paint under 1 second, query p95 under 50 ms, and documented scroll performance target.
OPEN: Signed updater: signed manifest verification, staged install, compatibility/downgrade policy, health check and rollback. Acceptance: fake update server rejects unsigned/tampered/widened/downgrade packages and restores a failed install.
OPEN: Router training pipeline: small-data generation, CPU training/evaluation/export and reproducible dataset versioning. Acceptance: documented `gen_data --small`, train, eval and export commands execute and report measured thresholds.
OPEN: Remote team hub and multi-user ACLs, only after local identity, event authorization and cross-device sync design are implemented. Acceptance: isolated users cannot access another user's runs, messages, keys or blackboard.
OPEN: Packaging/release pipeline: reproducible daemon/dashboard/extension distribution, migration smoke and signed release artifact verification. Acceptance: clean install, upgrade, rollback and uninstall fixtures pass on supported OSes.
OPEN: Optional local-model classification and broader embedding families; these limitations are documented in `docs/INTELLIGENCE.md`.
OPEN: Multi-user/team memory authorization and skill script/resource execution; these are not claimed as implemented.
OPEN: Full JSON Schema validation, cumulative retry budgets, configurable concurrency/workflow deadlines, compensation actions and generic in-flight worker continuation.
OPEN: Provider-backed PDF/DOCX/XLSX/image generation and format-specific validation. See `docs/WORKFLOWS.md`.
```

## Outstanding requirements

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

## Skipped or unavailable checks

- Controlled browser and dashboard E2E tests run as part of `npm test`; the optional live external-site integration test is separate and requires `ORCA_EXTERNAL_TESTS=1`.
- No live model provider, OAuth connector, desktop accessibility adapter, GPU fine-tune, scale benchmark or VS Code extension package check was run in this invocation. These are not reported as passing.
- See `docs/KNOWN_LIMITS.md` for known implementation gaps and environmental constraints.
