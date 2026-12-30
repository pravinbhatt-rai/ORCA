# ORCA Security Audit

Audit date: 2026-12-30. Scope: source-level security review and executed existing tests. This is not a penetration test. No live external provider or external user data was used.

## Executive assessment

The core tool path has meaningful defense in depth: schemas are checked before policy, policy decisions include tier/risk/taint/context, approved tool arguments are hash-bound, registry grants are one-use, built-in implementations require registry dispatch, filesystem paths are jailed, and shell invocation uses an OS sandbox on supported systems. Approval continuation is AES-GCM encrypted at rest.

The primary security boundary remains a same-user, loopback trust assumption. Dashboard authentication now uses a bootstrap password, expiring HttpOnly/SameSite sessions, same-origin mutation checks and CSRF tokens. Authenticated local users still share all persisted records; there is no principal ACL and the system must not be exposed as a multi-user service. Phase 3 now applies profile tool/MCP/tier allowlists in the runtime, and delegation capabilities are intersected and approved against exact arguments. MCP child servers still run as the daemon user without OS isolation. Several direct HTTP state mutation routes permit forged actor fields. Redaction is a small regex set, not a comprehensive DLP system. Provider endpoint validation is subject to DNS rebinding because the checked lookup is not pinned to fetch. Approval UI can only show redacted arguments. Browser requests are routed through an address-pinning proxy with private-address checks and bounded responses, but hostile-site and resolver-rebinding tests remain incomplete; desktop interaction is disabled/not implemented.

## Threat model and assets

Assets include provider credentials, encrypted approval transcripts, workspace files, local memories, run messages/blackboard, provider profile metadata and exported audit/run records. Trust boundaries are: local browser/process to API; model to tool registry; tool/provider/MCP output to model; daemon to shell/MCP subprocess; daemon to SQLite/OS vault. The application remains single-user and is not safe to expose to LAN or a reverse proxy. Dashboard API authentication blocks unauthenticated local reads, but all authenticated sessions currently share local persisted records.

## Phase 3 update

`AgentRuntime.run` now filters provider tool schemas and dispatch by profile allowed tools, MCP servers, and permission tier. `runDelegatedAgent` intersects requester, target, and requested capabilities; `agent.delegate` requires approval bound to exact arguments. `blackboard.write` uses expected-version compare-and-set. Tests cover a restricted delegated child, cycle rejection, cancellation propagation, and stale blackboard writes. These controls do not solve authenticated cross-session record access, forged supervisor actor fields, MCP OS isolation, or broad secret-leak coverage. See [`COLLABORATION.md`](COLLABORATION.md).

## Findings

| ID | Severity / status | Finding | Exact source/functions |
|---|---|---|---|
| SEC-01 | HIGH / PARTIAL | API authentication and CSRF are implemented; authenticated sessions still share all records | `server.mjs:dashboardSession`, `/api/auth/login`, `handle`, `currentSessionId` |
| SEC-02 | MEDIUM / PARTIAL (runtime grant enforced; exhaustive matrix outstanding) | Per-agent tool/MCP/tier allowlists are checked when schemas are offered and at runtime dispatch; direct supervisor API actor fields still bypass a user identity boundary | `runtime.mjs` profile loading/tool filter and dispatch; `server.mjs` profile APIs and supervisor state routes |
| SEC-03 | HIGH / PARTIAL | MCP trusted process has same-user privileges; no sandbox | `mcp-manager.mjs:53–64,65–85` |
| SEC-04 | HIGH / PARTIAL | Sensitive content can leak in MCP errors, model context, DB/export | `core.mjs:7–14`; `mcp-manager.mjs:68,78–79`; `server.mjs:418,425` |
| SEC-05 | HIGH / PARTIAL | Approval reviewer sees redacted preview; hash covers raw args | `runtime.mjs:204–230`; `server.mjs:211–224`; `app.js:496–501` |
| SEC-06 | HIGH / PARTIAL | Provider DNS answer not pinned to request | `llm.mjs:9–25`, provider `fetch` calls at `:40–61` |
| SEC-07 | MEDIUM / PARTIAL | Filesystem path checks can race with open/write; overwrites not diff-reviewed | `runtime.mjs:41–65,336–357` |
| SEC-08 | MEDIUM / PARTIAL | Direct supervisor APIs accept forged actor/recipient metadata | `server.mjs:286–291,354–389` |
| SEC-09 | MEDIUM / PARTIAL | Memory search ignores memory scope/owner | `runtime.mjs:431–439` |
| SEC-10 | MEDIUM / PARTIAL | General crash recovery/shutdown does not reconcile all in-flight work | `server.mjs:101–184,187–242,428–432` |
| SEC-11 | MEDIUM / PARTIAL | Event storage/replay can grow without retention/backpressure | `server.mjs:83–85,280–283` |
| SEC-12 | MEDIUM / PARTIAL | Shell sandbox lacks Linux test coverage and resource quotas | `runtime.mjs:22–39,303–309`; `runtime.test.mjs:57–69` |
| SEC-13 | LOW / PARTIAL | Migration legacy detection uses `agents` table alone | `migrations.mjs:306–325` |
| SEC-14 | LOW / PARTIAL | Error/log sanitization does not cover all external error payload persistence | `server.mjs:425`; `mcp-manager.mjs:68,78–79`; `runtime.mjs:252–261` |

## Detailed remediation notes

### SEC-01 — Local API identity

- **Existing behavior:** Server binds only `127.0.0.1`; `Host` allow-list accepts localhost/127.0.0.1 configured port. Mutating requests with a present nonmatching Origin are rejected. No session cookie, authorization token, CSRF token or authenticated actor is checked. Dashboard `api()` does not send an auth token.
- **Expected behavior:** Same-user local data and approval workflows must have a defined access control boundary; session and CSRF state must be validated for every sensitive route.
- **Technical deficiency/impact:** Local processes can call every API. A local browser attack surface can issue requests under the fixed local identity. `currentSessionId` always returns `local-loopback`, so session-scoped approvals are process-wide, not user-session-specific.
- **Dependencies:** Session middleware, bootstrap credential generation, auth state store, UI fetch integration.
- **Recommendation:** Implement a local bootstrap token and expiring cookie; add CSRF validation and per-session authorization; rotate/revoke sessions and reject missing auth on all data endpoints. If deliberately maintaining no-auth mode, expose it as explicit opt-in and add stronger browser-origin protections.
- **Acceptance/tests:** Unauthorized GET/POST/PUT/DELETE denied; valid local session works; origin/host/cookie/CSRF cases tested; two sessions cannot use each other’s grants.

### SEC-02 — Agent allowlists

- **Existing behavior:** Agent DB has `allowed_tools` and `allowed_skills`; runtime loads only prompt, max steps/tokens and provider ID. Registry provider tool list is filtered by `allowedAgents` only for specs that define that property; built-ins have no agent restrictions.
- **Expected behavior:** Model-visible and executable capabilities are intersected with explicit per-agent grants and registry availability.
- **Impact:** Least-privilege claims do not hold for built-in tools. Policy risk remains a guardrail but does not meet agent authorization.
- **Dependencies:** Catalog migration/loader, registry authorization context.
- **Recommendation:** Normalize allowlist JSON, clamp provider schemas and dispatch, require explicit grant or safe default policy.
- **Acceptance/tests:** Every built-in/agent pair tested; hidden tool direct call denied; malformed catalog fails closed.

### SEC-03 — MCP isolation and lifecycle

- **Existing behavior:** Servers are initially untrusted/disabled and require agent grants. Tool schemas are validated/imported; calls have timeouts/signals and response bound. Stdio env only receives configured names, but process runs under daemon user. HTTP transport has redirects rejected and reconnect options. Stop/shutdown calls transport close.
- **Expected behavior:** Strong host isolation, resource controls and reliable whole process-tree termination for arbitrary trusted extensions.
- **Impact:** Once trusted, a server can read/write any files the user can access and initiate network connections. A child descendant may outlive transport close; no sandbox enforcement exists.
- **Dependencies:** sandbox process runner, OS process supervisor, capability/health tracking.
- **Recommendation:** Treat trust as arbitrary code execution in UI/docs; execute within OS sandbox/least-privilege account; supervise process group/job and bound memory/CPU/fds; test on crash/restart.
- **Acceptance/tests:** Fake MCP attempts host-file read/network/write and is blocked; all descendants exit after stop/timeout/daemon exit; health/reconnect state is tested.

### SEC-04/14 — Redaction and error surface

- **Existing behavior:** `redact` masks selected key names, `sk-`, GitHub token prefixes, Bearer patterns and emails. HTTP error envelope hides generic internal causes; top-level log writes request ID, path, status/code and public message. MCP `last_error` stores `error.message.slice(0,300)` and is exposed through list/get; MCP call wraps original message into thrown error. Tool errors can include tool-originated text in context and model response.
- **Expected behavior:** No credentials/private prompts or tool output in operational logs/export/public errors without a deliberate safe policy.
- **Impact:** An MCP server can put sensitive text in a thrown error; generic token patterns miss other credential formats; output is persisted in MCP status and can be returned to UI. Known-pattern redaction does not guarantee safe export.
- **Dependencies:** Typed remote errors, structured allowlisted fields, export policy.
- **Recommendation:** Persist fixed error codes and operator-safe messages; retain detailed diagnostics only in an opt-in protected local channel; use structured secret-field redaction and test realistic tokens/PII.
- **Acceptance/tests:** Secret corpus inserted in provider/MCP/tool errors, events, audit, DB and export; no secret appears; model still receives a safe actionable error.

### SEC-05 — Approval preview integrity

- **Existing behavior:** Runtime hash uses raw JSON arguments; DB stores redacted JSON for reviewer. Approval decision must send exact hash. Runtime verifies hash/status and obtains a policy-bound registry grant.
- **Expected behavior:** Human approval is informed by the exact effective action, including overwrite diff and values that change recipient/target/content.
- **Impact:** Hidden values can affect side effects although the hash check passes. UI wording “Exact arguments” overstates a redacted preview.
- **Dependencies:** Approval rendering and write diff.
- **Recommendation:** Show every decision-relevant value safely; display redacted values with clear labels and explain irreversible effects; use a canonical action summary + diff in approval object.
- **Acceptance/tests:** Attack fixture changes hidden/redacted recipient/path/value; reviewer view exposes difference or forces fresh review; args mutation is rejected.

### SEC-06 — SSRF / DNS rebinding

- **Existing behavior:** For remote HTTPS endpoints `validateProviderEndpoint` resolves DNS and rejects if any currently returned address is private/local. HTTP is allowed only for loopback. The provider later calls global `fetch` by hostname, resolving DNS again.
- **Expected behavior:** Enforced network destination at connection time, with redirect and IP policy applied to each connection.
- **Impact:** DNS can change after validation, potentially causing a private-address request. `fetch` redirect handling for provider adapters is default and is not explicitly set to `error` (MCP HTTP does set redirect protections).
- **Dependencies:** Safe HTTP agent/dispatcher, redirect policy, IP parsing and DNS tests.
- **Recommendation:** Resolve and pin addresses via an appropriate dispatcher, validate each redirect or disallow redirects, preserve TLS SNI/certificate hostname validation; re-check loopback/private address classes including mapped IPv6.
- **Acceptance/tests:** Rebinding fake DNS, redirect to private IP, IPv4/IPv6 unusual encodings, mixed public/private records and timeout tests cannot reach a private target.

### SEC-07 — Workspace write race

- **Existing behavior:** `jailedPath` resolves real root/target and rejects symlink escapes. It returns the absolute path; actual `writeFile` occurs later. New files validate their parent. Writes use `flag:'w'` and edit performs read then write.
- **Expected behavior:** Same path identity at authorization, approval and atomic write; no symlink replacement or concurrent update race.
- **Impact:** A same-user process can replace target/parent between validation and use. Existing files are overwritten after approval but dashboard does not render a diff.
- **Dependencies:** platform-specific no-follow open/rename, versioned before-image and approval diff.
- **Recommendation:** Open relative to checked directory handles, validate inode, check before-image immediately before atomic commit, preserve safe modes and fsync as needed.
- **Acceptance/tests:** Symlink-swap and concurrent-edit test on Darwin/Linux; no outside file changed; approved diff exactly matches committed change.

### SEC-08/09 — State attribution and scope

- **Existing behavior:** Worker runtime messages constrain recipient to active agent, run is parent ID; board access uses ACL and task prefix. HTTP supervisor APIs allow clients to send `from_agent`, `author_agent`, owner, and run IDs. `memory.search` queries every row, without scope/owner restriction.
- **Expected behavior:** Server derives actor and membership, and access is consistently scoped to run/session/workspace.
- **Impact:** Local API callers can create misleading attribution or query unrelated memory scope. Single-user threat model reduces but does not remove the issue.
- **Dependencies:** Auth context and central state service.
- **Recommendation:** Derive identity from validated scope; validate run before mutations; separate supervisor identity; scope memory query and filter private scope.
- **Acceptance/tests:** Forged agent/run, deleted/inactive agent, cross-run memory and ACL tests.

### SEC-10/11 — Crash, cancellation and streaming

- **Existing behavior:** Approval continuation survives restart. Parent signal is passed to workers and tools; provider adapters accept signals. Planner request currently omits `signal`. SSE replay subscribes before database read and de-duplicates buffered IDs; retained run events are unbounded. Shutdown closes server, then MCP manager and database, but does not abort active controllers first.
- **Expected behavior:** Every active provider/worker/tool is canceled or recovered, event delivery is bounded, shutdown drains safely, and replay has documented delivery semantics.
- **Impact:** Planner cancellation can be delayed; workers can persist after parent state/DB close; queue/replay growth can exhaust resources over time.
- **Dependencies:** scheduler recovery state, graceful shutdown orchestration, event retention/backpressure.
- **Recommendation:** Pass signal to planner and use bounded cancellation; shutdown aborts/drains before DB close; add retention and stream backpressure.
- **Acceptance/tests:** Abort while planning, workers, shell, MCP and approval; kill/restart at each state boundary; stream concurrency/slow reader tests prove bounded memory and no lost persisted IDs.

### SEC-12/13 — Sandbox/migration

- **Existing behavior:** macOS sandbox denies network and restricts workspace writes; Linux bubblewrap intended equivalent. Runtime tests cover Darwin only. Migrations are transactional and tested in-memory; legacy baseline is inferred from only `agents` existence.
- **Expected behavior:** Platform behavior verified and migration adoption based on complete known schema fingerprints.
- **Impact:** Linux sandbox may be absent or differ; unexpected partial DB may be marked v1 and then fail. No CPU/memory ceiling or real historical upgrade evidence.
- **Dependencies:** OS CI, schema fixtures/backup.
- **Recommendation:** Platform-gate tool availability, test Linux escape semantics, enforce resource limits, validate legacy schema fingerprint and preserve backup.
- **Acceptance/tests:** Linux sandbox and database historical version matrix, injected partial migration, rollback and data checks.

## Controls verified by current tests

- `core.test.mjs`: redaction basics; taint asks; tool/tier policy matrix; policy config; exact hash changes; router basic choice.
- `tool-registry.test.mjs`: executable availability, output validation, one-use grant and argument tampering.
- `runtime.test.mjs`: write approval, traversal, shell boundaries on host, cancellation of already-aborted signal, ACL/task scope, token budget and recovery.
- `server.test.mjs`: Host rejection, request limits/error envelopes, provider profile routing via local fake, approval hash mismatch and restart continuation.
- `mcp-manager.test.mjs`: stdio trust/grant, cwd/env validation, Streamable HTTP fixture.
- `secrets-native.test.mjs`: real Darwin store/read/rotate/delete only when verify enables and prerequisites exist.

These tests are useful evidence, not a complete security assurance. There is no fuzzing, property-based test, browser security test, external pentest, Linux sandbox test, Windows vault test or full export/log leak corpus.

## Phase 6 browser findings

| ID | Status | Finding |
|---|---|---|
| BROWSER-01 | PARTIAL | `packages/daemon/src/browser-automation.mjs:resolvePublicHost`, `safeHttpUrl`, `proxyHttp`, `proxyConnect`: HTTP(S), public-address checks and address-pinned proxy paths are implemented. Controlled tests reject loopback/link-local/reserved destinations. DNS-rebinding harness, redirect-to-private tests, and resolver/TLS edge cases remain unverified. |
| BROWSER-02 | PARTIAL | `BrowserAutomation.session`, `navigate`, `fetchPublic`: contexts are isolated by run/agent/session, bounded to 8 tabs and 16 sessions, use a proxy and block service workers. Sessions do not survive daemon crash; popup, browser crash and cancellation lifecycle coverage is incomplete. |
| BROWSER-03 | PARTIAL | `BrowserAutomation.download`, `screenshot`: file types are allowlisted, checked against MIME and selected signatures, size-capped, and workspace paths are checked after parent resolution. Symlink race protection is not descriptor-based; concurrency/swap testing remains open. |
| BROWSER-04 | PARTIAL | `formContext`, `submit` and ToolRegistry `authorize/execute`: form submission is a `send`-risk action with approval hash binding and a recomputed context hash covering page URL, form destination/method/control and visible non-secret values. Changed context is rejected. The local controlled test verifies this path; full daemon approval UI and malicious-page manipulation tests remain open. |
| BROWSER-05 | PARTIAL | `readSource`, `storeResearchSource`, `verifyTaskResult`: sources are persisted with provenance and untrusted classification; source-ID completion checks reject invented IDs. Search-result quality, publication-date extraction, source disagreement and citation accuracy need broader tests. |

The main remaining browser security implications are local data confidentiality in persisted page-source text, the general same-user local API trust model, incomplete hostile-site/DNS tests, and unverified crash/cancellation behavior. Desktop interaction is absent and does not capture the screen.

## Phase 6 closure evidence (2026-12-30)

The previous PARTIAL rows above are superseded by this evidence update for Phase 6 browser scope. The residual limitations below remain in force.

| Requirement ID | Implementation location | Test location | Verification result | Remaining limitations/security implications |
|---|---|---|---|---|
| PH6-01 external navigation, extraction, source attribution/persistence, timeout and redirects | `packages/daemon/src/browser-automation.mjs`: `navigate`, `fetchPublic`, `readSource`; `packages/daemon/src/server.mjs`: `storeResearchSource`, source API; migration 19 | `browser-automation.test.mjs`, `browser-dashboard.integration.test.mjs` | PASS; controlled HTTP failures/redirects and source persistence pass; external IANA research passes under opt-in test | Public content can change; source text is stored local user data; citation excerpt checks do not prove entailment. |
| PH6-02 dashboard E2E and error path | Dashboard run/approval handlers in `packages/dashboard/public/app.js`; central registration and execution in `server.mjs`/`runtime.mjs` | `packages/daemon/test/browser-dashboard.integration.test.mjs` | PASS; Playwright UI creates runs, sees state, approves the exact form submit, and records a private-target tool failure | E2E uses a local fixture and deterministic fake provider. |
| PH6-03 popup, crash recovery, timeout, cancellation and cleanup | `BrowserAutomation.session`, `navigate`, `start`, `close` | `packages/daemon/test/browser-automation.test.mjs` | PASS; popup closes, timeout/cancel reject, a closed Chromium is relaunched, proxy clients are destroyed | Relaunch is fresh and drops cookies, tabs and page state. |
| PH6-04 resolver rebinding and approval target binding | `resolvePublicHost`, `proxyHttp`, `proxyConnect`, `formContext`, `submit`; `ToolRegistry.authorize/execute` | `browser-automation.test.mjs`, dashboard E2E, ToolRegistry exact-args tests | PASS; changed DNS answer and changed form state reject, approval argument/context are rechecked | Test-only allowlist permits named private hosts; never set for production. |
| PH6-05 hostile content and exfiltration defense | `runtime.mjs` calls `wrapUntrusted`; browser proxy and download validation; browser tool allowlist | `browser-automation.test.mjs`, `browser-dashboard.integration.test.mjs`, `core.test.mjs` | PASS; hostile text is wrapped as tool data, private exfil request is blocked, disallowed download rejected, no submit before approval, browser adapter has no eval/shell tool | Coverage is deterministic fixture based, not a full external-site penetration test. |
| PH6-06 evidence-backed report completion | `readSource`, `workflow-engine.mjs:verifyTaskResult` | `browser-automation.test.mjs`, `browser-dashboard.integration.test.mjs` | PASS; stored source and quoted excerpt accepted; fabricated quote rejected; actual daemon source row survives worker execution | Text matching does not prove a claim follows from its source. |

**Phase 6 status: COMPLETE.** This closes browser-scope findings BROWSER-01 through BROWSER-05. It does not close general local API identity, multi-user authorization, source-data retention, arbitrary public-site content safety, dashboard-wide accessibility, or performance benchmark findings. Desktop automation remains absent and disabled by default.

## Immediate security acceptance gate

Do not expose the service beyond loopback. Before adding connectors or more tool execution, close SEC-01/02/03/05/06/07 and add their failure tests. Track `npm audit` in CI. Re-run all suites serially after changing native vault or provider tests; concurrent `npm test` and `npm run verify` caused a transient macOS Keychain integration failure in this audit, while serial runs passed.

## Phase 4/5 update

Workflow approvals now bind action and context hashes; a changed hash is rejected. Completion checks require a valid parsed structured response and configured criteria, and the scheduler records a failed task when verification fails. Workflow artifacts are realpath-confined to the configured workspace, limited to regular files under 50 MB, and recorded with SHA-256/version/provenance. Imported skills are marked untrusted and do not receive executable capabilities from their metadata. Memory retrieval applies scope/access/expiry filters and rejects credential-like content at write time.

Residual Phase 4/5 risks remain: team/user authorization is not a multi-user boundary, skills are instruction-only, generic mid-task recovery is blocked rather than automatically continued, compensation is absent, output contracts validate required keys but not complete JSON Schema, and external artifact providers are not implemented. Approval nodes record an approval but do not execute their described action. Do not expose the daemon beyond its local threat model based on these controls alone.

## Phase 8 security governance status

See [`PHASE8_SECURITY_GOVERNANCE.md`](./PHASE8_SECURITY_GOVERNANCE.md) for the requirement-by-requirement evidence and limitations. Phase 8 is **PARTIAL**, not complete. The runtime and registry centralize policy evaluation for registered tools, exact approval binding is enforced, and SQL triggers make the audit table append-only for ordinary application operations. The current host's macOS sandbox aborts and command execution fails closed. Independent connector-path audit, process/memory quotas, comprehensive adversarial coverage, and tamper evidence against direct database access remain open.
