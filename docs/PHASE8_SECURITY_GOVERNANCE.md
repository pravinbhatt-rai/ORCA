# Phase 8 Security, Autonomy and Governance

## Status

**PARTIAL.** Phase 8 has policy, audit, approval, taint and lifecycle foundations, but it does not meet the full acceptance criteria. Do not enable unrestricted autonomous operation. The macOS sandbox available in this environment aborts (`SIGABRT`) and ORCA correctly fails closed; Linux `bubblewrap` isolation has not been exercised here. Several required adversarial tests and resource controls remain open.

## Implemented controls and evidence

| Requirement | Implementation | Verification | Result / limitation |
| --- | --- | --- | --- |
| Central policy decision | `packages/daemon/src/core.mjs:decidePolicy`, `permissionTiersForAction`; `packages/daemon/src/tool-registry.mjs:ToolRegistry.authorize`; runtime dispatch in `packages/daemon/src/runtime.mjs:AgentRuntime.run` | `packages/daemon/test/core.test.mjs`, `tool-registry.test.mjs`, `runtime.test.mjs` | Multi-tier deny/ask/allow, autonomy mode, taint and exact argument hash are covered. Tool authorization grants are one-use and bind tool identity plus argument hash. Session/workspace grants are tool-wide for low impact actions, not argument-specific. High impact remains ask. |
| Permission tiers | `core.mjs` defines READ/WRITE/EXEC/NETWORK/SCREEN/HIGH_IMPACT; tool specs declare `requiredTiers`; shell requires write+exec; browser network actions declare network | core, registry and browser tests | Partial inventory: external connectors must be reviewed for complete tier declarations. |
| Shell containment | `runtime.mjs:sandboxInvocation`, `AgentRuntime.executeBuiltin`; allowlisted command paths, argument arrays, filtered environment, timeout and output cap | `runtime.test.mjs` | Fails closed where sandbox cannot run. No memory or process-count quota. Linux bwrap path is not verified on this host. macOS implementation currently unavailable on this host. |
| Workspace filesystem | `runtime.mjs:jailedPath` and builtin file operations | runtime traversal tests | Path traversal is tested. Symlink escape coverage exists for workspace files, but full adversarial cross-platform matrix remains open. |
| Tainted content | `core.mjs:wrapUntrusted`; runtime wraps external/tool output and makes tainted non-read actions require approval | `core.test.mjs`, `runtime.test.mjs` | Instruction separation is represented in context and taint gates writes. This is not a semantic guarantee against all prompt injection. Imported skills are always untrusted and cannot be activated until a deterministic evaluator exists. |
| Approval binding | `tool-registry.mjs:authorize`; runtime checkpoints; `/api/approvals` decision route in `server.mjs` | registry and runtime checkpoint tests; dashboard integration tests | Exact arguments hash and tool identity are checked; stale/replayed decisions are rejected. Human approval UI displays a redacted argument view. |
| Append-only audit | migration 20 in `migrations.mjs`; audit events in `server.mjs` and `runtime.mjs` | `migrations.test.mjs` | SQLite update/delete triggers prevent normal application mutations. This is not tamper-proof against a user/process with direct database file access. |
| Agent evaluations | migration 21, `/api/agents/:id/evaluations`, activation gate in `server.mjs` | `intelligence.integration.test.mjs` | Persisted, run-derived completion/policy/tool metrics gate activation. Correctness is explicitly `unverified`; user corrections are unavailable. This is not a complete benchmark suite. |
| Skill lifecycle | skill version history and lifecycle routes in `server.mjs` | `intelligence.integration.test.mjs` | New skills cannot self-assert trust. Activation returns 501 until deterministic skill tests are implemented. |
| Lifecycle proposals | `POST /api/proposals` validates bounded evidence, diff, risks and tests; permission widening is rejected | No dedicated proposal integration test yet | Proposal creation is implemented, but there is no complete review diff UI or safe application/rollback pipeline. Approval only changes proposal status. |
| Autonomy modes | `core.mjs`; `settings.autonomy_mode` and policy response in `server.mjs` | core/server tests | Assisted asks on non-read, supervised follows grants/defaults, autonomous only auto-allows explicitly permitted read-only actions; high impact always asks. More connector-level verification required. |

## Known gaps

- The single decision function is the intended dispatch point for registry tools, but the complete repository-wide audit of every external operation has not proven that no non-tool side-effect path bypasses it.
- Classification currently distinguishes local/untrusted context in runtime decisions; there is no comprehensive data classification model or per-field taint tracking.
- Web and connector SSRF/DNS-rebinding protections need a dedicated hostile-network suite. Existing browser URL checks do not prove DNS pinning across resolution and connection.
- The audit log is append-only through normal SQL operations but not cryptographically chained or protected from direct filesystem/database administrators.
- Sandbox process count, CPU, memory, and descendant cleanup limits are incomplete. The current allowlist is narrow but configurable through daemon environment.
- Lifecycle proposal records can be submitted and reviewed, but do not apply a verified change. No self-modification runs automatically.
- Evaluation correctness, evidence quality, latency budgets, user correction rate, and resource consumption are not all measured with independent validators.
- Cross-agent/workspace, forged MCP result, unsafe skill, CSRF, secret-exfiltration and approval replay cases need a unified adversarial suite. Some individual controls are covered; the full matrix is not.
- Rollback/version history is present for library items, but atomic recovery under failed updates and skill activation are not fully verified.

## Verification commands

Run `npm test`, `npm run build`, `npm audit`, and `npm run verify`. A passing unit/integration suite does not close the security gaps above. `npm run verify` also checks the implementation backlog and must not be weakened to claim Phase 8 completion.
