# Troubleshooting

## Dashboard does not start

- Run `node bin/orca.mjs doctor` and inspect `~/.orchestra/orca.log` (or configured `ORCHESTRA_HOME`).
- Check whether `ORCHESTRA_PORT` is already in use. ORCA binds to `127.0.0.1` only.
- Confirm Node.js 22+ and run `npm ci`, then `npm run build`.

## Login fails

- Read the local password from `ORCHESTRA_HOME/dashboard.password`, or restart with `ORCHESTRA_DASHBOARD_PASSWORD` set.
- Failed attempts are throttled. Password files and the data directory must remain private.

## Ollama not detected

- Start Ollama and verify `http://127.0.0.1:11434/api/version` locally.
- Confirm a model is installed with `ollama list` and use the exact model ID.
- Run provider discovery and capability verification. Discovery alone does not verify tool use.

## Run is waiting for approval

This is a persisted workflow state. Open dashboard Approvals, inspect the exact redacted arguments, and approve or deny there. The CLI `orca run --wait` reports the pending state and returns control rather than approving automatically.

## Browser tool unavailable

Install Playwright Chromium with `npx playwright install chromium`. Browser tools also enforce public-host and download policies; private-target blocks are expected. Desktop automation is not implemented.

## MCP server failure

Run `orca mcp list`, `orca mcp test <id>`, then inspect server transport, command/URL, environment and tool grants. Do not put credentials in command arguments. MCP crash/reconnect support and native connector coverage are incomplete.

## Database check or restore

Stop ORCA and run `orca db check`. Make a backup before manual repair. `orca db restore <file>` refuses while the daemon status endpoint responds and validates integrity before replacement. Keep the timestamped pre-restore database. Restore behavior has deterministic fixture coverage, not a cross-platform filesystem matrix.

## Verification is nonzero

Inspect `docs/VERIFICATION_REPORT.md`. A failed test/check is a direct failure; open backlog items also keep `npm run verify` nonzero. Do not edit the backlog merely to make the command green.
