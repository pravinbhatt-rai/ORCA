# Known limits

Reviewed 2026-12-30. For current component-by-component state and evidence, see [IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md). This document lists limitations that remain after inspecting the current source; older claims in `REPOSITORY_AUDIT.md` are historical unless they agree with that ledger.

## Security and runtime

- The local service is single-user and loopback-bound. It has dashboard password/session and CSRF protections, but no remote deployment contract, multi-user authorization, reverse-proxy support, or production session rotation/revocation.
- Central tool policy and exact-argument approval are implemented and tested. The audit database rejects ordinary SQL update/delete operations, but the local OS administrator can still alter or replace the database file.
- Shell execution uses platform-specific sandboxing and fails closed when a supported sandbox is unavailable. Darwin tests run here; Linux sandbox behavior is not verified in this environment. CPU/memory quotas and a supported Windows shell sandbox are absent.
- Shutdown closes HTTP, browser, MCP and database resources. SIGINT/SIGTERM now abort non-approval active run controllers and wait up to five seconds for cleanup; approval-suspended runs retain their checkpoint. A direct active provider/MCP worker shutdown test is still missing.
- Secret adapters exist for macOS, Linux, Windows and a VS Code abstraction. Only the macOS Keychain native check ran here; Linux/Windows vaults and actual extension-host integration remain unverified. Full secret-leak scans across crash output and all export paths are incomplete.
- MCP stdio children run with the daemon OS identity and are not OS-isolated. Tool-level trust, grants, policy, timeouts and cancellation do not provide process sandboxing.
- Browser sessions are isolated and crash recovery starts a fresh context. Cookies, tabs, form state and history are not restored. Source excerpts can be checked against stored text, but semantic claim entailment is not proven.

## Providers, agents and integrations

- Mock, Anthropic, OpenAI-compatible and native Ollama adapters exist. Fake-server tests exercise the provider contracts; those tests do not establish live cloud or current local-model behavior. The current recorded verification did not run a live Ollama task.
- Local-only mode blocks configured remote provider calls through supported selection, discovery and verification paths. It is application policy, not an operating-system network firewall.
- Routing is deterministic and explainable but its checked-in evaluation remains weak (recorded baseline: 20% expected-agent accuracy and 60% expected-tool recall). It should not be described as production-quality selection.
- Collaboration persists child runs, messages and blackboard data, but worker-initiated delegation, some crash recovery, and concurrent delivery stress cases remain open. General ambiguous in-flight workflow work is blocked on restart rather than resumed automatically.
- MCP supports explicitly trusted stdio and Streamable HTTP servers; native OAuth/API-key adapters for named services such as GitHub, Gmail, Drive, Calendar, Slack, Discord and Notion are not included.
- Agent/skill proposal and version infrastructure is partial. Proposal approval does not automatically mutate library contents, and full rollback/activation behavior is incomplete. Do not claim a self-managing agent lifecycle.
- Desktop interaction is not implemented. No screen capture or desktop process is started.

## Dashboard, data and scale

- Dashboard operations tested against the daemon include run creation, workflows, providers, approvals and browser research. Not every page/control has browser-level end-to-end coverage; some catalog views are read-only.
- The dashboard has no automated axe/keyboard accessibility suite, responsive browser matrix, or seeded large-catalog test. A browser E2E check for the complete collaboration graph and every dashboard action remains open.
- SSE cursor replay is implemented and tested. Retention, slow-client backpressure and multi-client stress remain open.
- Memory retrieval and scoped metadata exist, but full-text search, complete edit/delete/expiry workflows and multi-user ACLs are incomplete.
- The performance script measures local plan construction and in-memory SQLite operations. It does not benchmark models, throughput, real database contention, MCP, browser rendering or large dashboard datasets. No production performance target is established.

## Installation and release

- Node.js 22 or newer is declared. CLI lifecycle and package dry-run are tested on macOS. Linux/Windows install scripts and native secret stores were not exercised in this environment, so those platforms are not claimed as verified.
- There is no signed updater or release artifact pipeline, and no verified platform-specific installer, upgrade/rollback matrix, or demo recording. Setup scripts are preflight/setup helpers, not proof of cross-platform product support.
- `npm run verify` intentionally fails while the implementation backlog has open requirements. The last recorded full run had 88 tests (86 passed, 0 failed, 2 skipped), with build, dependency audit and package checks passing; the requirements gate remained failed at 38 open / 20 closed. See [VERIFICATION_REPORT.md](./VERIFICATION_REPORT.md) for the generated command evidence and timestamp.
