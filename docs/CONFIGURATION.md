# Configuration reference

ORCA reads environment variables at daemon startup. Profiles, policies, models, workflows and most dashboard settings are persisted in SQLite under `ORCHESTRA_HOME`.

| Variable | Default / use |
|---|---|
| `ORCHESTRA_HOME` | `~/.orchestra`; private database, password, checkpoint key and logs. |
| `ORCHESTRA_PORT` | `4173`; HTTP dashboard/API port. The daemon binds to loopback. |
| `ORCHESTRA_WORKSPACE` | Process working directory; root for workspace operations and artifacts. |
| `ORCHESTRA_DASHBOARD_PASSWORD` | Optional bootstrap password. If absent, first launch writes `dashboard.password` under the data directory. |
| `ORCHESTRA_PROVIDER` | Optional startup provider: `mock`, `openai-compatible`, or `anthropic`. Defaults to mock if no provider configuration is supplied. |
| `ORCHESTRA_BASE_URL` | Startup provider endpoint; use loopback for local services. |
| `ORCHESTRA_MODEL` | Startup provider model ID. |
| `ORCHESTRA_API_KEY` | Optional OpenAI-compatible startup secret; do not put real credentials in checked-in files. |
| `ANTHROPIC_API_KEY` | Optional Anthropic startup secret. |
| `ORCA_SHELL_COMMAND_ALLOWLIST` | Optional comma-separated executable path allowlist for shell tool. Dangerous execution remains policy-gated and sandbox-dependent. |
| `ORCA_INSTALL_CHROMIUM=1` | Setup-script opt-in to install the Playwright Chromium browser. |
| `ORCHESTRA_VERIFY_NATIVE_SECRETS=1` | Internal verification flag used by `npm run verify` for the platform credential-store integration. |
| `ORCA_EXTERNAL_TESTS=1` | Opt-in live external-site research test. Default tests use controlled local fixtures. |

The root `.env.example` contains non-secret example values and is not automatically loaded by the daemon. Copy values into the environment of the daemon process or use dashboard provider configuration, which stores secret references via the configured secret-store implementation. Avoid exporting credentials in shell history or issue reports.

## Workspace and permissions

Set `ORCHESTRA_WORKSPACE` to a directory the local user intends ORCA to read/write. Review `docs/SECURITY.md` and `docs/PHASE8_SECURITY_GOVERNANCE.md`. The daemon is local-only by default. `autonomy_mode` and permission-tier decisions are persisted in Settings. High-impact actions still require an explicit approval. A local dashboard session is not a multi-user ACL boundary.

## Example

```sh
export ORCHESTRA_HOME="$HOME/.orchestra"
export ORCHESTRA_WORKSPACE="$HOME/projects/example"
export ORCHESTRA_PORT=4173
node bin/orca.mjs start
```
