# Phase 5 workflow engine

## Status

Core persistent DAG execution, state history, exact-context approval records, deterministic completion checks, artifact metadata, restart blocking, bounded parallelism, and dashboard controls are implemented. Phase 5 is PARTIAL overall because input/output schema validation is shallow, compensation actions and configurable concurrency/delegation policy are missing, and generated binary document/image artifacts need provider-backed implementations.

| Subsystem | Status | Evidence |
|---|---|---|
| DAG validation and bounded loops | PARTIAL | `packages/daemon/src/workflow-engine.mjs: validateWorkflowDefinition`; cycles/unknown dependencies are rejected and loops expand to at most 10 iterations. Loops have no dynamic exit predicate. |
| Dynamic planning | PARTIAL | `packages/daemon/src/server.mjs: executeOrchestratedRun`; planner prompts are constrained to active agents/tools/capabilities and output is validated. Resource estimation and a true available skill catalog are not planner outputs. |
| Persistent task states | COMPLETE | `workflowTask`, `workflowTaskState` persist checked transitions and state history in `subtasks`; idempotency key is deterministic per run/node. |
| Recovery and duplicate prevention | PARTIAL | Restarted in-flight nodes are blocked pending reconciliation; completed child runs are restored. Generic in-flight work is not transparently resumed and compensation is absent. |
| Pause/resume/cancel/retry | PARTIAL | `/api/runs/:id/{pause,resume,retry,cancel}` plus shared abort signals. Pause takes effect at boundaries; concurrency is fixed at three and no run deadline exists. |
| Verification | PARTIAL | `verifyTaskResult` requires valid structured output and checks configured fields/tools/artifacts/status. JSON Schema types/constraints and independent review are not implemented. |
| Human approval | COMPLETE | `workflow_approvals` binds exact action args and context hashes; API rejects changed hashes. Approval nodes record decisions and do not execute the approved external action themselves. |
| Artifact handling | PARTIAL | `recordArtifact` confines paths to the workspace and stores MIME, source task, provenance, version and SHA-256. It records files emitted by fs.write/fs.edit; it does not generate PDF/DOCX/XLSX/images itself. |
| Templates | PARTIAL | Ten definitions are exposed through `/api/workflow-templates`; unavailable tool/capability requirements remain visibly unavailable. |
| Observability | PARTIAL | Persisted task state, dependencies, attempts, approvals, artifacts, token usage and named events are available. Dedicated graph progress/elapsed/model-cost details are incomplete. |

## Phase 6 research workflow integration

The `research-report` template now uses two independent researcher nodes and a report node. Browser sources persist to the workflow root even when a worker runs under a child run ID. `sources_cited` checks that evidence claims include an excerpt found in a recorded source and that inline report IDs resolve to sources from that workflow. It verifies provenance and quote presence; it does not establish that the source is authoritative or that the quote semantically proves the claim. See [RESEARCH.md](RESEARCH.md).

## Findings

### WF-1 — Schema contracts are not fully enforced

- **Source/function:** `packages/daemon/src/workflow-engine.mjs: validateWorkflowDefinition`, `verifyTaskResult`.
- **Behavior:** Schema objects are persisted; required output keys and structured-result fields are checked.
- **Expected:** Validate schema types, nested values, enums and input before dispatch.
- **Deficiency:** Only `required` output keys are checked; node input is not validated against JSON Schema.
- **Security:** Invalid planner output can reach an agent or falsely satisfy a shallow output contract.
- **Dependencies:** A JSON Schema validator and bounded schema policy.
- **Recommendation:** Add a maintained validator, schema size/depth bounds, input construction and per-node output validation.
- **Acceptance/tests:** Invalid type, nested shape, extra-property and missing-required cases fail before/after execution; no node is marked completed after schema failure.

### WF-2 — Workflow budgets and concurrency need richer limits

- **Source/function:** `packages/daemon/src/server.mjs: executeOrchestratedRun`; `packages/daemon/src/runtime.mjs: AgentRuntime.run`.
- **Behavior:** Run-wide token ceiling, agent token/cost limits and per-node timeout/token ceilings are enforced; scheduler admits up to three simultaneous tasks.
- **Expected:** Per-agent and per-run budgets, configurable concurrency, run deadline and resource estimates.
- **Deficiency:** Per-node token allowance resets across a retry; concurrency is fixed; provider cost can be unavailable; no workflow wall-clock deadline exists.
- **Security:** A retry can consume more than the node’s declared token allowance; long-running DAGs rely on per-node timeouts only.
- **Dependencies:** Durable per-node usage counters and scheduler configuration.
- **Recommendation:** Persist cumulative attempt usage and add workflow deadline and concurrency controls.
- **Acceptance/tests:** Retries cannot exceed cumulative budget; wall-clock deadline cancels all descendants; concurrency never exceeds configured limit.

### WF-3 — Restart favors side-effect safety over automatic continuation

- **Source/function:** `packages/daemon/src/server.mjs: executeOrchestratedRun`, `scheduleParentRecovery`, `resumeCheckpointedApproval`.
- **Behavior:** Completed tasks restore from child runs; ambiguous in-flight tasks are blocked to avoid repeating side effects; approval continuations use encrypted checkpoints.
- **Expected:** Persistent recoverable execution with explicit reconciliation for ambiguous effects.
- **Deficiency:** Generic worker continuation is not resumed; blocked tasks require manual retry after reconciliation. Compensation is not available.
- **Security:** Re-running a partially completed external action could duplicate effects; the current block avoids automatic duplication.
- **Dependencies:** Tool idempotency keys and external connector transaction semantics.
- **Recommendation:** Add tool-specific idempotent resume/reconciliation and compensation metadata before retrying external writes.
- **Acceptance/tests:** Crash at each tool boundary yields either one committed effect or an explicit blocked state; retries cannot duplicate writes.

### WF-4 — Artifact creation is file-recording, not universal format generation

- **Source/function:** `packages/daemon/src/server.mjs: recordArtifact`.
- **Behavior:** Workspace file outputs are path checked, hashed and versioned with provenance.
- **Expected:** Markdown, text, JSON, CSV, PDF, DOCX, XLSX, source changes and configured generated images.
- **Deficiency:** There are no binary document/image generation tools or format validators; MIME recognition is metadata only.
- **Security:** Workspace realpath containment is checked before recording; external tools receive relative artifact metadata, not arbitrary paths.
- **Dependencies:** Document and image providers plus safe artifact storage API.
- **Recommendation:** Add format-specific generation/validation only with registered providers, and expose artifact metadata through `/api/runs/:id/artifacts`.
- **Acceptance/tests:** Every listed type has a valid file fixture, checksum verification, path escape rejection and provenance.

## Routes

- `GET /api/workflow-templates`
- `GET /api/workflow-approvals?run_id=...`
- `POST /api/workflow-approvals/:id` with exact `args_hash` and `context_hash`
- `POST /api/runs/:id/pause`, `/resume`, `/cancel`
- `POST /api/runs/:id/retry` with a failed/blocked `task_id`
- `GET /api/runs/:id/artifacts`

## Tests

`packages/daemon/test/workflow-engine.test.mjs` covers DAG/cycle validation, bounded loops, tool grants, output verification, state transitions and honest template availability. `packages/daemon/test/collaboration.integration.test.mjs` covers parallel work, conditional skip, retry, cancellation, delegation and run-budget exhaustion. Migration tests cover the workflow schema upgrade. Crash timing, deadline, artifact binary formats and full approval invalidation remain areas for more tests.
