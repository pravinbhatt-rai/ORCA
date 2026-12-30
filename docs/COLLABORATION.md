# ORCA Collaboration Engine

Status: **PARTIAL**. This describes code present in this checkout, including the boundaries that still prevent a complete multi-agent platform claim.

## Runtime and agent contracts

`packages/daemon/src/agent-contract.mjs` defines and validates specialist profiles: role, responsibilities, evaluation tasks, tool/MCP/skill/model allowlists, schemas, context and token limits, cost budget, step/time limits, retries, and delegation policy. Startup seeds and enriches the built-in registry. `GET/POST /api/agents` and `GET/PUT /api/agents/:id` expose persisted profiles. `AgentRuntime.run` applies profile tool/tier/MCP/skill constraints and bounded execution. These contracts are runtime controls, but no interactive dashboard profile editor or version history exists.

`executeOrchestratedRun` remains ORCA's scheduler. It plans dependency waves, runs up to three global workers concurrently, persists child runs and subtasks, evaluates conditional nodes, and shares token accounting. Retry attempts are bounded by profile policy and only repeat failed, step-limited, or deadline-limited runs when the worker made no non-read side effect. Workers share root token/step accounting; the global token limit is 30,000. Cost limits can be enforced only when a provider returns `usage.cost_usd`.

## Delegation and permissions

The `agent.delegate` registry tool calls `runDelegatedAgent`. Delegation checks target profile, enabled policy, child/depth limits, cycles, and duplicate task hashes. The child receives the intersection of source-agent permissions, target-agent permissions, and explicitly requested tools/MCP servers. Child work persists as runs and delegation requests and contributes events, results, and tool actions to the root synthesis. `agent.delegate` is an approval-gated `send` risk; approval is bound to the exact serialized tool arguments and policy grant.

Approval is currently the local policy/approval gate. ORCA does not ask a separate supervisor LLM to authorize each delegation. The supervisor model may synthesize results, but there is no automated review-correction loop or deterministic artifact validator. Consequently, worker claims and the final synthesis report `verification.state: unverified`.

## Communication and shared state

Messages are scoped to a root run, ordered, time-bounded, and delivered until an agent acknowledges them with `agent.ack`. This provides at-least-once delivery; consumers must tolerate redelivery. Blackboard entries carry run/task scope, ACLs, version, provenance, and history. Updates with an expected version use compare-and-set and return conflict on stale versions. Worker result entries are persisted and made readable to the supervisor.

## Results and recovery

Structured results carry status, summary, evidence, artifacts, decisions, unresolved questions, errors, confidence, and verification state. Root synthesis includes participating agents, delegation trace, tool actions, approval records, provider-reported cost state, and elapsed time. Provider-reported costs are not guaranteed; absent cost usage is explicitly recorded as unavailable.

Encrypted approval checkpoints recover an interrupted approval continuation. General in-flight planner/worker execution does not have equivalent durable continuation. A daemon crash can leave work requiring operator retry, and an external side effect may need reconciliation. Conditional skipped subtasks are restored from persisted subtask rows to avoid duplicate skip records.

## Explicit limits

- No independent supervisor-model approval or automatic review/correction rounds.
- No general restart recovery for in-flight provider calls or workers.
- Cost budgets depend on provider usage metadata.
- Agent profiles have API support but no full dashboard editor/version history.
- Browser automation profile can use scoped Playwright browser tools when Chromium is installed. Desktop interaction is not provided by this engine.
- Integration tests exercise parallel workers, delegation and exact approval, retries, cancellation, cycles, conditional branches, and shared token exhaustion. There is no large-scale concurrency or benchmark suite.
