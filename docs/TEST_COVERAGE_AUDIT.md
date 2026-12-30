# ORCA Test Coverage Audit

## Phase 6 closure update (2026-12-30)

Latest `npm test`: **80 tests total, 78 passed, 0 failed, 2 skipped**. Skips are the opt-in external-site integration (run separately and passed) and native credential-vault test (enabled by `npm run verify`, where Darwin passed). Browser evidence covers controlled navigation/extraction, isolated sessions, stale tabs, timeout/cancellation, source provenance, redirects/network failures, downloads, screenshot artifacts, exact form approval and tool identity, resolver rebinding, popup closure, browser relaunch, hostile content and dashboard E2E. Remaining limitations are semantic citation entailment, full public-site penetration coverage, cookie/tab restoration after crash, desktop automation and live-provider E2E.

Audit date: 2026-12-30. Commands were run on Node v22.22.2 and npm 10.9.7. Test coverage status describes evidence in the repository, not source-code statement coverage; no coverage instrumentation is configured.

## Executive result

- **`npm test`: PASS**, current run has 80 tests total, 78 passed, 0 failed, 2 skipped. The opt-in live external test passed separately; the default skip is expected. Native Darwin vault integration passed under verify.
- **`npm run build`: PASS**, but this is selected-file `node --check`, not compilation, typechecking, bundle generation, lint or package validation.
- **`npm run verify`: FAIL at the unchanged backlog gate**, because 38 implementation requirements remain open and 20 are marked closed. Build, Node suite and native Darwin secret-store steps pass. Browser crash/popup/hostile-page/dashboard/source tests are included in the Node suite; scale, Linux/Windows native vault, live providers, connector and packaging suites remain absent.
- No Istanbul/V8 coverage report, coverage thresholds, full dashboard E2E suite, benchmark harness or platform CI matrix exists. Playwright is a runtime dependency and powers controlled browser adapter tests.
- Running `npm test` and `npm run verify` concurrently in this host caused a transient failure in the Darwin Keychain secret-create HTTP integration (500 instead of 201). Running `npm test` serially passed. Serial `npm run verify` passed its native Keychain test. Treat host Keychain concurrency as a test isolation/flakiness concern, not a product failure finding.

## Test file map

| Test file | Count | What it covers | Evidence status and gaps |
|---|---:|---|---|
| `packages/daemon/test/core.test.mjs` | 7 | Redaction basics, taint forcing ask, policy matrix, config validation, stable argument hash, one router fixture, untrusted wrapper | PARTIAL: no broad secret corpus, no golden routing benchmark, no fuzzed policy configs. |
| `packages/daemon/test/errors.test.mjs` | 2 | Typed envelope fields and hiding generic internal causes | PARTIAL: not every route/status/error class or SSE/provider/MCP failure boundary. |
| `packages/daemon/test/llm.test.mjs` | 3 | Endpoint validation, local fake OpenAI-compatible tool/usage and timeout, manager selection/usage | PARTIAL: no Anthropic fake-server tests, no real provider, cancel fixture, malformed response/error corpus, DNS rebinding/redirect test. |
| `packages/daemon/test/mcp-manager.test.mjs` | 3 | Stdio discovery/call/trust/agent grants; unsafe env/cwd; HTTP fixture auth/discovery/call | PARTIAL: no process escape/descendant termination, failed startup, collision, reconnect/backoff, cancellation, output-limit or crash recovery fixture. |
| `packages/daemon/test/migrations.test.mjs` | 4 | Synthetic legacy-shaped upgrade, idempotency, baseline install, rollback injection, checkpoint authenticated encryption | PARTIAL: no actual historical populated DB snapshots, backups, FK/data invariant migration matrix, partial-schema startup path. |
| `packages/daemon/test/planner.test.mjs` | 4 | Website heuristic, provider-plan validation, dependency waves/cycles/limits, fallback | PARTIAL: no random DAG/property tests, planner provider HTTP contract, nested delegation or policy budget tests. |
| `packages/daemon/test/runtime.test.mjs` | 17 | Read tool, policy audit, errors, filesystem jail/write approval, Darwin shell bounds, policy overrides, approval replay/restart, search/edit, Git, aborted signal, taint, messaging/blackboard ACL, shared token budget | PARTIAL: no live provider; no Linux shell; no active cancellation propagation stress; no agent allowlist enforcement; no filesystem race test; no broad crash matrix. |
| `packages/daemon/test/secrets-native.test.mjs` | 1 | Native vault store/read/rotate/delete on host when enabled | UNVERIFIED cross-platform: Darwin verify ran; Linux/Windows were not available. The normal `npm test` skip is expected. |
| `packages/daemon/test/secrets.test.mjs` | 4 | Three mocked Darwin/Linux/Windows adapters round-trip, rotate and delete without argv secrets; VS Code SecretStorage adapter fake | UNVERIFIED integration: native Linux/Windows vaults and an extension host were not run. |
| `packages/daemon/test/server.test.mjs` | 2 | Large HTTP integration covering workflows, route, provider profile endpoints, SSE reconnect, approval, task/blackboard, selected/fake provider usage, Host; restart approval continuation | PARTIAL: strong API integration but no browser UI, auth/session because auth absent, real connector, provider live, full crash boundaries or cleanup stress. |
| `packages/daemon/test/browser-automation.test.mjs` | 4 | Public host policy; controlled navigation/extraction/session/download/timeout/cancel/popup/relaunch/source/form approval; resolver rebinding; opt-in IANA site/source test | PARTIAL: semantic source entailment and broad public-site security are not established. External test is skipped by default and passed with `ORCA_EXTERNAL_TESTS=1`. |
| `packages/daemon/test/browser-dashboard.integration.test.mjs` | 1 | Playwright dashboard starts runs; browser navigation/extraction; exact submit approval; source persistence; target failure; hostile content wrapper | PARTIAL: local fixture and deterministic fake model only; not a production provider/browser security test. |
| `packages/daemon/test/tool-registry.test.mjs` | 4 | Builtin schema/availability, output schema, grant argument replay binding and exact tool-identity binding | PARTIAL: runtime allowlist behavior still has separate open coverage. |

Current total: 80 test cases, including 2 default skips. Per-file counts above are the primary summary; exact totals are from the latest serial `npm test` run.

## Phase 6 requirement evidence

Requirement IDs PH6-01 through PH6-06, implementation locations, test locations, results and limitations are recorded in [`RESEARCH.md`](./RESEARCH.md). All mandatory Phase 6 requirements are COMPLETE. The external IANA test passed when explicitly enabled; the dashboard test uses controlled local services. No benchmark or public-site penetration claim is made.

## Feature-to-test matrix

| Feature | Current evidence | Status | Required next tests |
|---|---|---|---|
| Model output used in planning | `server.test.mjs` local fake provider returns JSON plan; `planner.test.mjs` validates plan output | PARTIAL | Anthropic and compatible malformed/empty/tool-bearing planner response contract, cancel while awaiting planner, provider failure fallback assertions. |
| Model output used by worker tools | `runtime.test.mjs` scripted provider/tool loop; server fake profile integration | PARTIAL | Full provider fixture tool task on each adapter, not just selected output; tool-call argument malformed/unknown calls. |
| Provider selection | server fake integration tests default, manual agent, task override and research auto profile | PARTIAL | All workflow step/per-agent/default precedence combinations, disabled/missing profile race, browser selection fields, provider actual model response metadata. |
| Exact approval binding | core hash and registry grant tests; HTTP mismatch; restart continuation | PARTIAL | UI diff assertion and raw/redacted comparison, concurrent duplicate decisions, approval reuse/replay, expired decision across restart. |
| Worker authorization | runtime assigned-task/key ACL test and MCP agent grant test | PARTIAL | Agent tool allowlist, memory scope, forged HTTP actor/run, inactive/deleted agents, cross-run isolation and parallel ACL stress. |
| SQLite migrations | in-memory tests for v1–v11, repeated application, transaction rollback, sample legacy row retention | PARTIAL | Representative prior-release DB fixtures, backup/restore, corruption/partial schema, migration process-kill/restart and complete row/FK invariants. |
| Cancellation | already-aborted runtime signal; shell receives AbortSignal; MCP tool call receives signal | PARTIAL | Abort active provider, planning request, all parallel workers, MCP call, shell, approval wait and shutdown, asserting no background process/state mutation. |
| Event replay | HTTP test resumes after `Last-Event-ID`; implementation subscribes before replay and deduplicates IDs | PARTIAL | Concurrent emit at replay boundary, many clients, slow reader/backpressure, event retention/paging, daemon restart and duplicate-ID idempotence. |
| MCP trust/lifecycle | Local fake stdio and Streamable HTTP fixtures | PARTIAL | OS isolation, child tree cleanup, startup deadline, tool collision, malformed schema, server disconnect, reconnect, grant revoke, output cap and cancel. |
| Sensitive data | basic regex redaction, provider profile leak checks on Darwin, safe provider error envelope | PARTIAL | Credential/PII test corpus through logs, DB, WAL, exports, MCP errors, tool results, shell stderr, snapshots; Linux/Windows vault. |
| Crash recovery | Approval continuation restart test and checkpoint crypto test | PARTIAL | Process crash at parent/child lifecycle boundaries, recovery of stale running rows, exact-once side effects, SIGTERM drain and corrupt checkpoint/key. |
| Dashboard | Playwright adapter fixtures exist; no full dashboard E2E suite | PARTIAL | Add Playwright scenarios for every nav page/action and verify persisted state plus keyboard/focus/accessibility. |
| Connectors | No service connector test files | MISSING | Fake OAuth/PKCE, token refresh/revoke and per-service search/read/write approval tests. |
| Performance | No benchmark scripts/data seed | UNVERIFIED | Seed 150/400/80/20k target; report p50/p95, render, memory, event storage and router quality. |
| Build and release | Syntax check only | PARTIAL | Clean install, package artifact, migration smoke, platform matrix, lockfile audit gate and reproducible release/rollback. |

## Test quality and harness findings

1. `server.test.mjs` combines many unrelated integration scenarios into one long test; failures surface at a line in a large sequence and later behaviors are skipped. Split by workflow and preserve common fixture helpers.
2. HTTP tests use random ports and temp dirs but one test reaches actual macOS Keychain with a fixed secret-vault service. Concurrent test invocations can race the native store and should be serialized or use process-unique namespaces.
3. `runtime.test.mjs` mocks provider calls directly for most tests; it proves runtime behavior, not provider wire compatibility. Provider integration test is OpenAI-compatible only.
4. MCP tests use local fixtures but do not test malicious process containment or robustness to long-lived child descendants.
5. Skip reporting is legitimate for OS-gated test only; other absent suites are documented as not implemented, not as pass/skip in verify output.
6. No line/branch coverage is captured, so percentages or untested-source claims cannot be made.
7. Test data and expected counts are small. No load, soak, concurrency stress, fault injection beyond selected approval/provider failure, or browser race test.

## Recommended coverage gates

- Keep `npm test` and build serial in verify; isolate native vault key names per invocation.
- Add `npm audit --audit-level=low` to verify/CI and preserve lockfile.
- Emit per-suite PASS/FAIL/SKIP with reason; do not let a TODO checkbox count as test execution.
- Add provider/MCP fake-server contracts, approval/UI diff tests, all-active-worker cancellation, full restart matrix and auth/allowlist adversarial tests.
- Add browser E2E for every dashboard control before classifying dashboard COMPLETE.
- Add coverage instrumentation only after product acceptance mapping; set thresholds per critical package and report branch coverage.

## Phase 4/5 coverage update

Latest full `npm test`: **78 passed, 0 failed, 2 skipped (80 total)**. `npm run build` passes. `npm audit` reports zero known vulnerabilities.

Still not proven: every dashboard interaction in a browser, pause/resume race behavior, generic task crash continuation, configurable concurrency/deadline, cumulative token use across retries, compensation, binary artifact generation/integrity for every listed format, route quality at scale, provider live inference, and performance claims. The normal test run skips the native OS vault integration and the opt-in external browser test; `npm run verify` runs the native vault test on this host, and the live IANA browser test was run separately.

Latest compatibility and local browser fixture: Node `v22.22.2` / npm `10.9.7` satisfies the declared Node `>=22` engine. The browser test started Chromium and a local controlled HTTP site. `npm run verify` completed build/tests/native Darwin vault checks successfully but its aggregate exit is FAIL because the backlog gate still has 38 open tracked requirements.
