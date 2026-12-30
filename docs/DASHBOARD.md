# ORCA Operating Dashboard

Run `npm start` and open `http://127.0.0.1:4173`. The daemon binds to loopback. On first launch it creates `dashboard.password` in `ORCHESTRA_HOME` (default `~/.orchestra`) with owner-only file permissions. Set `ORCHESTRA_DASHBOARD_PASSWORD` to supply a password instead. The browser session is an eight-hour HttpOnly, SameSite=Strict cookie. Mutations require a same-origin request and the session CSRF token.

## Live records and actions

The dashboard reads the daemon's SQLite-backed APIs. Overview counts and events, runs, agents, skills, tasks, approvals, provider profiles and usage, model catalog, MCP inventory, connectors, memories, workflows, policy and audit history are persisted records. Generic collection views request 100 rows at a time and expose previous/next controls; the daemon caps each request at 250 rows. The run inspector and canvas use recorded run/subtask/event/blackboard/artifact data. EventSource uses same-origin session cookies and the run stream replays persisted events after reconnect.

Agent profile create, edit, clone, deactivate, archive, restore and version rollback call the agent APIs. Agent activation is deliberately not offered as a successful dashboard action: the daemon requires reviewed permissions and passing test results, but no real agent evaluation runner is wired into this dashboard. The JSON profile editor submits to daemon validation. Memory edit, delete, expiry and permission changes use persisted memory APIs. Workflow export downloads the saved definition returned by the daemon. Provider test/discovery/verification and MCP connection, trust and grant actions call their corresponding daemon operations.

## Security boundary

Every `/api/*` route except status and login requires a session. Mutating routes also require an exact Origin match and CSRF token. Host validation remains restricted to the daemon's loopback hostnames. Static responses set a restrictive same-origin CSP, `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, no-referrer and a restrictive permissions policy. There is no WebSocket endpoint; live updates use authenticated, same-origin EventSource.

The login password file is a local bootstrap secret; protect the OS account and `ORCHESTRA_HOME`. Session storage is in memory and sessions end on daemon restart. Failed sign-ins are throttled after five attempts. Tests may explicitly set `ORCHESTRA_TEST_AUTH_BYPASS=1` for isolated local fixtures; do not set this in a normal daemon environment.

## Known limits

- Per-agent usage and completion rate are derived from persisted run token counts and completed/failed terminal runs; cancelled and still-running jobs are excluded. This is an execution-history ratio, not an independent quality evaluation.
- The dashboard does not provide an agent evaluation runner, so activation remains gated.
- Native OAuth integrations for Gmail, Drive, Calendar, Slack, Discord and Notion are not implemented. Connector cards describe persisted connector inventory; they do not imply a connected account.
- Update entries are not offered as operational controls because signed update manifests and install/rollback are not implemented.
- Collections are paginated but lists are not virtualized; very large-scale browser performance has not been benchmarked.
- Settings expose existing provider, local-only and policy controls. Retention, dashboard password rotation, custom default-agent selection and a dedicated logging configuration UI are not implemented.
- There is no WebSocket auth path to verify because no WebSocket server is implemented.

## Verification evidence

Dashboard authentication, cookie flags, CSRF rejection, authenticated mutation, generated password file mode, memory expiry/permission update and static security headers are covered in `packages/daemon/test/dashboard-auth.test.mjs`. Page navigation and agent/skill/memory/policy actions are covered in `packages/daemon/test/dashboard-operations.integration.test.mjs`; browser run/approval and research flows are covered in `packages/daemon/test/browser-dashboard.integration.test.mjs`.
