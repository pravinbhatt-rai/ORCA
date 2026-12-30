# ORCA CLI reference

Run from the source checkout with `node bin/orca.mjs <command>`. `package.json` also exposes the `orca` executable for local/global npm linking. The daemon API remains authenticated; the CLI reads `ORCHESTRA_DASHBOARD_PASSWORD` or the private `ORCHESTRA_HOME/dashboard.password` file for API commands.

| Command | Behavior |
|---|---|
| `orca start` | Starts a detached local daemon, records its PID and appends stdout/stderr to `ORCHESTRA_HOME/orca.log`. |
| `orca stop` | Confirms the PID command is this ORCA daemon before sending SIGTERM; waits up to 10 seconds. |
| `orca status` | Reads the unauthenticated loopback `/api/status` endpoint. |
| `orca doctor` | Reports Node/platform, daemon, SQLite integrity/schema version and Ollama `/api/version` reachability. |
| `orca models list` | Lists persisted discovered models. |
| `orca models discover [provider-id]` | Calls the provider discovery API for one enabled provider, or each enabled profile. |
| `orca agents list` | Lists persisted agents. |
| `orca agents inspect <agent-id>` | Reads the validated persisted agent profile. |
| `orca mcp list` | Lists MCP server records and state. |
| `orca mcp test <server-id>` | Runs the server's existing MCP connection test API. |
| `orca tools list` | Lists registered and catalog-only tools. |
| `orca run <task> [--wait]` | Queues a persisted run. With `--wait`, polls until terminal state or approval is required. Review pending approvals in the dashboard. |
| `orca workflow list` | Lists saved workflow definitions. |
| `orca logs [lines]` | Prints the last 100 lines by default (maximum 5000) from `orca.log`. |
| `orca db check` | Runs SQLite `integrity_check` and reports migration count/version. |
| `orca db backup [file]` | Creates a consistent `VACUUM INTO` backup and validates it; backup file is mode 0600 where supported. |
| `orca db restore <file>` | Requires daemon stopped, validates a staged copy, moves the old database and sidecars to a timestamped pre-restore name, then installs the backup. |
| `orca verify` | Runs the repository `npm run verify` gate. |

`ORCHESTRA_HOME` and `ORCHESTRA_PORT` select data directory and API port. The command names match the present API. Some requested surfaces (workflow execution controls, broad metrics, API-key management, migrations export) are not CLI commands and are not claimed here.
