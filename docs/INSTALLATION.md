# Installation and first run

## Requirements

- Node.js 22 or newer and npm.
- A private writable home directory for the SQLite database, dashboard password, secrets and logs.
- Chromium is optional and only needed for browser tools. Install it with `npx playwright install chromium`.
- Ollama is optional and installed separately. ORCA does not download model weights or install Ollama.

## From a source checkout

macOS:

```sh
scripts/setup-macos.sh
node bin/orca.mjs start
node bin/orca.mjs status
```

Linux uses `scripts/setup-linux.sh`; Windows PowerShell uses `scripts/setup-windows.ps1`. These platform scripts check the OS/Node version and run `npm ci`. Only the macOS setup preflight and daemon were run in this environment. Linux and Windows setup/install/runtime compatibility are **unverified** and must not be treated as supported releases yet.

Open `http://127.0.0.1:4173`. On first daemon launch, ORCA creates `ORCHESTRA_HOME/dashboard.password` with restrictive file permissions. Read it locally to sign in, or set `ORCHESTRA_DASHBOARD_PASSWORD` before startup. Do not paste it into logs/issues.

## First-run path

There is no interactive onboarding wizard yet. The current manual path is:

1. Run `node bin/orca.mjs doctor` for Node, daemon, database and Ollama checks.
2. Choose the workspace with `ORCHESTRA_WORKSPACE` before starting the daemon.
3. Install/start Ollama separately and pull a chat model. Example: `ollama pull qwen2.5:7b`.
4. In the dashboard Settings, add an **Ollama native** profile with URL `http://127.0.0.1:11434` and the installed model ID.
5. Discover models and run provider verification. Tool calling is only enabled when capability evidence supports it.
6. Select the provider/default agent and set autonomy and tool policies in Settings.
7. Add MCP servers only when needed; review each server/tool grant before use.
8. Create a New run in the dashboard or run `node bin/orca.mjs run "Summarize this workspace"`.
9. Use the dashboard Approvals page for sensitive actions and Runs for persisted outcomes.

No cloud API key is required for a local Ollama profile. The default mock provider is deterministic test/demo mode, not a real model.

## Data and upgrades

The default data directory is `~/.orchestra`. Stop the daemon before restore or manual database maintenance. Before upgrading, run `orca db backup`; then update the source and run the platform setup script (`npm ci`). Migrations run automatically on daemon start. Check `orca db check` and `orca status` after the upgrade. Keep the generated `.pre-restore-*` database until the restored instance has been checked.

There is no signed installer, release artifact, automatic updater, or tested cross-platform upgrade/rollback package yet. This repository does not claim a production release.
