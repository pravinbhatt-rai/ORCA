# Phase 10 Engineering Report

## Release decision

**PARTIAL — not a production release.** The repository now has a source-based installer path, an `orca` CLI, database check/backup/restore, setup guides, and release verification. macOS setup preflight and local daemon/CLI paths were exercised on this host. Linux and Windows are **not declared compatible** because no clean-host installs or runtime tests were performed there. No signed installers, published package, updater, release tag, or demo recordings exist.

## Implemented

- `bin/orca.mjs` exposes start/stop/status/doctor, model discovery/list, agent list/inspect, MCP list/test, tool list, task run, workflow list, log tail, `verify`, SQLite integrity check, backup and restore.
- `package.json` declares the `orca` executable and package contents. It remains a private source package at version 0.1.0, not a published release.
- `scripts/setup-macos.sh`, `setup-linux.sh`, and `setup-windows.ps1` check platform and Node 22+, run `npm ci`, and optionally install Playwright Chromium. Ollama is separate and model weights are not bundled.
- SQLite backup uses `VACUUM INTO`; backup files are restricted where supported and integrity-checked. Restore requires the daemon stopped, validates a staged copy, preserves the prior database and SQLite sidecars, and then replaces the database.
- Installation, configuration, CLI, API, local/cloud model, examples, troubleshooting and release guides are in `docs/`.
- GitHub Actions runs deterministic tests, build checks, dependency audit, package dry run, routing baseline and local performance baseline.

## Verified in this environment

- Platform: macOS 27.3.1, Apple Silicon, Node v22.22.2, npm 10.9.7.
- `ORCA_SETUP_CHECK_ONLY=1 scripts/setup-macos.sh`: passed; no dependency changes made by the preflight.
- CLI tests: daemon start/status/stop, help, SQLite integrity, consistent backup, stopped-daemon restore, and data preservation passed in local fixtures.
- `npm pack --dry-run --ignore-scripts`: passed through release verification.
- See `docs/VERIFICATION_REPORT.md` for the exact final run timestamp, commit, check output and test skips.
- Final `npm run verify`: **86 passed, 0 failed, 2 skipped** across 88 tests. Lint, typecheck, build, dependency audit, package dry-run, routing harness, performance baseline, and native macOS secret-store integration passed. The implementation backlog check failed with **38 open requirements and 20 closed**; verify therefore returned nonzero.

## Partial / not verified

- Setup scripts for Linux and Windows exist, but neither OS setup script/runtime was executed on its target OS. Their compatibility is not claimed.
- No onboarding wizard. First-run is documented manual steps: diagnostics, install Ollama/model, add/discover/verify profile, select workspace and permissions, configure MCP if needed, then run a task.
- Ollama was not confirmed reachable in this environment, and no real local model task was run. Cloud model and MCP live connectivity were not run.
- CLI commands are tested at the daemon lifecycle and database layer; the authenticated list/discover/run/MCP command matrix is not fully exercised end to end.
- No automatic pre-migration backup, signed artifact, package installer, release version bump/tag, updater, migration downgrade support, or release rollback package.
- Structured error logs exist and CLI can inspect the local log file; there is no complete metrics endpoint, opt-in telemetry system, or standardized support bundle.
- Demo prompts are documented in `docs/EXAMPLES.md`; the multi-agent fixture is automated/test-only. No release demo recordings are available.

## Skipped tests

The final verification report is authoritative for exact skip names. Current known environment-dependent skips are the opt-in live external website research test and the native OS credential-vault test that is not run under its opt-in flag. These skips are not passes.

## Known limitations and remaining risks

- Existing requirements backlog remains open; `npm run verify` intentionally exits nonzero until it is closed.
- Cross-platform secret-store verification, sandbox verification, provider behavior, database restore matrices and browser dependencies are not complete across OSes.
- Local database/backup files contain sensitive activity records and are not encrypted as a whole; protect the OS account and `ORCHESTRA_HOME`.
- Restore and migration behavior should be tried on a copied production-shaped database before relying on it for important data.
- Mock provider output is not real model execution. Workflow completion text is not a general correctness proof.
- Browser, connected-tool and autonomous actions continue to be governed by incomplete Phase 8 security gaps; do not expose the daemon beyond loopback.

## Release instructions

For a local macOS source install: run `scripts/setup-macos.sh`, then `node bin/orca.mjs start`; inspect the generated dashboard password in `ORCHESTRA_HOME`; run `node bin/orca.mjs doctor`; configure and verify Ollama in the dashboard; then start with a read-only workspace task. Use `node bin/orca.mjs db backup` before source upgrades and `node bin/orca.mjs db check` after startup. Follow `docs/RELEASE.md` for the manual upgrade/restore procedure.

Do not publish or label this as a production release until clean macOS/Linux/Windows install, restore, security, local-model and demonstration evidence is attached.
