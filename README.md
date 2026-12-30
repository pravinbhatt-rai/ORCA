# Orchestra

Orchestra is a local-first agent orchestration workbench. This repository contains a working Node.js service, SQLite-backed local state, a restrained web dashboard, a lexical catalog router, an approval queue, task board, memory notes, run inspector, and append-only audit records.

Browser/web research uses an optional Playwright Chromium adapter. Install Chromium with `npx playwright install chromium`; see [docs/RESEARCH.md](docs/RESEARCH.md) for scope and security limitations. Desktop interaction is not implemented.

## Run locally

Requirements: Node.js 22 or later and npm. Cloud provider keys are optional. Browser tools require `npx playwright install chromium`. Platform setup instructions and first-run steps are in [docs/INSTALLATION.md](docs/INSTALLATION.md).

```sh
npm run build
npm start
```

The CLI is also available as `node bin/orca.mjs`. Run `node bin/orca.mjs help` or see [docs/CLI_REFERENCE.md](docs/CLI_REFERENCE.md). Use `node bin/orca.mjs start`/`stop` for detached daemon management, and `node bin/orca.mjs doctor` for local diagnostics.

Open `http://127.0.0.1:4173` and sign in with the password in `~/.orchestra/dashboard.password`. Set `ORCHESTRA_HOME` to use another private data directory, `ORCHESTRA_DASHBOARD_PASSWORD` to provide a password directly, and `ORCHESTRA_PORT` to choose another port. API mutations require the dashboard session's CSRF token.

Use **New run** to route a task, create a persisted run, build a validated worker plan, and inspect its dependency stages, live worker events, shared blackboard, and final result. Independent stages run up to three workers concurrently; prerequisite stages wait for dependencies. Workers can send run-scoped messages and publish/read shared state. The default provider is deterministic mock mode, clearly distinct from a real model response. Cloud keys are optional.

### Local Ollama

Install Ollama and download a model that supports chat (and tool calling if agent tools are needed). Start the Ollama service, then add a provider in **Settings → Add provider** with type **Ollama native**, base URL `http://127.0.0.1:11434`, and the exact installed model ID. Use **Discover models** to refresh the persistent model catalog. The native adapter uses Ollama `/api/chat`, `/api/tags`, `/api/show`, `/api/version`, `/api/ps`, and `/api/embed`; local-only inference can be switched on in Settings to block remote providers. For example, after installing Ollama, run `ollama pull qwen2.5:7b`, then select `qwen2.5:7b` in the profile. ORCA does not install Ollama or download model weights.

Existing environment configuration remains supported: `ORCHESTRA_PROVIDER=openai-compatible`, `ORCHESTRA_BASE_URL`, `ORCHESTRA_MODEL`, and optionally `ORCHESTRA_API_KEY`; or `ORCHESTRA_PROVIDER=anthropic` and `ANTHROPIC_API_KEY`. Environment variables are read at daemon startup. OpenAI-compatible profiles support `/chat/completions` streaming and `/models` discovery when the endpoint implements those routes. No compatibility is inferred for tool or streaming behavior solely from a successful connection test.

Read/list/search, task and memory actions, and git inspection tools are available. Filesystem writes pause for approval and return their result to the same model turn. Pending approvals and encrypted model/tool continuation state survive daemon restart; approval decisions remain bound to the original argument hash, and expired approvals are denied. Continuation encryption uses a random 32-byte key in the private `ORCHESTRA_HOME/checkpoint.key` file (mode 0600). Use **Router** to preview catalog selection, **Approvals** to review exact redacted arguments, and **Task board** to track work. The audit page exports local records as JSON.

## Verification

```sh
npm test
npm run verify
```

`npm run verify` runs syntax lint, typecheck, build, all tests, dependency audit, package validation, deterministic routing evaluation, a local performance baseline, the native secret-store check, and the tracked implementation backlog gate. It exits nonzero while any tracked requirement remains open, and writes [`docs/VERIFICATION_REPORT.md`](docs/VERIFICATION_REPORT.md) with command output, skipped checks, environment, commit and timestamp. The routing and performance harnesses explicitly identify what they do not measure. See [`docs/QUALITY_ENGINEERING.md`](docs/QUALITY_ENGINEERING.md) for the test pyramid, benchmark interpretation, and remaining reliability work.

## Architecture

- `packages/daemon/src/server.mjs`: loopback HTTP API, SQLite schema, authentication, session/CSRF checks, bounded collection reads, and audit events.
- `packages/daemon/src/core.mjs`, `llm.mjs`, `runtime.mjs`: lexical router, provider adapters, bounded agent loop, policy checks, redaction, untrusted-content wrappers, and path-jailed read tools.
- `packages/dashboard/public`: static local dashboard with no remote scripts, fonts, or service calls.
- `docs/`: decisions, threat boundaries, operating notes, and known limitations.

See [BUILD_PROMPT.md](BUILD_PROMPT.md) and [ADDENDUM_PROMPT.md](ADDENDUM_PROMPT.md) for the full target system. This implementation is a working foundation, not a claim that all requested integrations and scale targets are already complete.

The canonical current engineering evidence is [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md). The actionable requirements remain in [docs/IMPLEMENTATION_TODO.md](docs/IMPLEMENTATION_TODO.md), with historical audit detail in [docs/REPOSITORY_AUDIT.md](docs/REPOSITORY_AUDIT.md) and actual operating limits in [docs/KNOWN_LIMITS.md](docs/KNOWN_LIMITS.md). The current collaboration engine, permissions and recovery behavior are documented in [docs/COLLABORATION.md](docs/COLLABORATION.md), with the ordered work plan in [docs/IMPLEMENTATION_ROADMAP.md](docs/IMPLEMENTATION_ROADMAP.md).

## MCP and connectors

ORCA can connect explicitly trusted stdio or Streamable HTTP MCP servers, import tools into its central registry, and grant selected tools to agents with workspace/session scopes. See [Connector and MCP status](docs/CONNECTORS.md) for setup, security boundaries, tested behavior, and native service integrations that are not yet implemented.

## Intelligence and persistent workflows

ORCA now includes local deterministic/BM25 task routing, capability inventory, scoped memory retrieval, reviewed agent/skill lifecycle operations, and versioned Ollama/OpenAI-compatible embeddings. Its Phase 9 routing smoke benchmark measures selection and policy decisions only; it does not execute models or agents. Persistent workflows support validated DAGs, bounded loops, conditional branches, persisted task transitions, restart blocking for ambiguous in-flight work, pause/resume/cancel/retry controls, exact-context approval records, deterministic completion checks, and workspace-confined artifact metadata. See [docs/INTELLIGENCE.md](docs/INTELLIGENCE.md), [docs/WORKFLOWS.md](docs/WORKFLOWS.md), and [docs/QUALITY_ENGINEERING.md](docs/QUALITY_ENGINEERING.md) for exact implementation status and remaining gaps.

Workflow templates only show as available when their required agent, tool and capability implementations are registered. A workflow node cannot pass its structured-result criterion on plain prose alone. Generated document/image formats, local-model classification, compensation actions, generic mid-task restart continuation, and complete multi-user isolation are not currently implemented.
