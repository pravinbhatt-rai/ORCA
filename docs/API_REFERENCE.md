# Local API reference

Base URL: `http://127.0.0.1:${ORCHESTRA_PORT:-4173}`. The daemon binds loopback. `GET /api/status` is a limited health endpoint. Other API paths require a dashboard session cookie. Mutating requests require same-origin `Origin` and `x-csrf-token`; obtain them via `POST /api/auth/login` with the dashboard password. This is a local dashboard API, not a stable remote multi-user API.

## Implemented route groups

| Resource | Routes |
|---|---|
| Auth / health | `GET /api/auth/status`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/status` |
| Overview / run events | `GET /api/overview`; persisted run events use `GET /api/runs/:id/events` and SSE uses `GET /api/runs/:id/stream`. |
| Agents | `GET/POST /api/agents`, `GET/PUT /api/agents/:id`, `POST /api/agents/:id/lifecycle`, `GET /api/agents/:id/versions`, `POST /api/agents/:id/evaluations` |
| Tools | `GET /api/tools` |
| Providers / models | `GET/POST /api/providers`, provider `PUT/DELETE`, `POST /api/providers/:id/models`, `/test`, `/verify`, `/default`; `GET /api/models` |
| MCP | `GET/POST /api/mcp/servers`; server `GET/PUT/DELETE`; `POST /connect`, `/disconnect`, `/test`, `/refresh`; `GET /tools` and `/grants`; tool-grant `PUT/DELETE` |
| Runs | `GET/POST /api/runs`, `GET /api/runs/:id`, `GET /events`, `GET /stream`, `POST /cancel`, `/pause`, `/resume`, `/retry`; subtask, agent, message, blackboard, artifact and source subresources are implemented under run IDs. |
| Workflows | `GET/POST /api/workflows`, `GET/PUT/DELETE /api/workflows/:id`, `POST /api/workflows/:id/run` |
| Skills, tasks, approvals, proposals, memories | Collection routes under `/api/skills`, `/api/tasks`, `/api/approvals`, `/api/proposals`, `/api/memories`; check the route implementation and dashboard for operation-specific methods. |
| Settings / export | `GET /api/settings`, `PUT /api/settings/:key`, `GET /api/export` |

The source remains the authoritative route/schema definition; no generated OpenAPI document or backwards-compatibility guarantee is provided yet. Error responses are sanitized. Avoid sending secrets in query strings or task text.
