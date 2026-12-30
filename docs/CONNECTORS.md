# Connectors and MCP

## Universal MCP path

The daemon uses the official `@modelcontextprotocol/sdk` client with stdio and Streamable HTTP transports. A server is created disabled and untrusted. After explicit trust and enablement, ORCA can test it, discover tools, and register each discovered capability as `mcp.<server_id>.<tool_name>` in the central `ToolRegistry`. Tool calls run through the same runtime policy and one-use authorization path as built-in tools.

The API and Tools dashboard support server create/edit/delete, trust and enablement, connect/disconnect, test, refresh, tool inventory, and per-tool allow/deny grants. Grants can be scoped to agent, workspace and session, carry action and risk metadata, and be revoked. Server-level allowed-agent configuration remains available. Disconnected tools are marked unavailable and calls fail until the server reconnects. Stdio child processes run as the daemon's OS user; they are not sandboxed from that user. Streamable HTTP endpoints are URL-validated and redirects are rejected. Credentials are supplied by environment variable name and values are not persisted in connector configuration.

The manager uses bounded initialization/discovery/call timeouts, retries initial connection attempts, monitors transport close/error, schedules bounded exponential reconnect with jitter, tracks active calls for cancellation, and stops clients/processes during shutdown. Tool schemas and permissions/provenance metadata are stored in the tool catalog. Tool outputs are wrapped as untrusted before returning to the model; policy checks still govern side effects.

Relevant code: `packages/daemon/src/connectors/mcp-manager.mjs`, `packages/daemon/src/tool-registry.mjs`, `packages/daemon/src/runtime.mjs`, MCP routes in `packages/daemon/src/server.mjs`, migration 13 in `packages/daemon/src/migrations.mjs`, and the Tools dashboard in `packages/dashboard/public/app.js`.

## Connector model status

Migration 13 extends the connector catalog with type, version, auth type, capabilities, configuration schema, scopes, latency and diagnostic fields, and adds scoped connector grant storage. `/api/connectors` reports discovered MCP connectors and built-in executable tools. This is a common inventory model, not yet a complete native connector SDK: built-in tools do not yet have independently configurable connector instances, and there is no OAuth/API-key connector lifecycle or native service adapter.

GitHub, Gmail, Drive, Calendar, Slack, Discord, Notion, browser/search and generic API integrations are not implemented as native connectors. They can be reached through a compatible MCP server, but that does not mean ORCA has verified a particular third-party server, package, authentication flow, or service permission model. No native OAuth PKCE, secure refresh-token storage, scope review, refresh, or revocation UI exists. The connector dashboard reports these limits rather than claiming the integrations are connected.

## Verification

The automated MCP fixtures exercise stdio and Streamable HTTP, discovery, real central-runtime tool dispatch, taint wrapping, grant and policy enforcement, cancellation, disconnection, refresh and deletion. Reconnection scheduling and failure recovery do not yet have a dedicated deterministic recovery test. Tool collision, malformed remote schema, comprehensive schema-failure, and secret-leak tests remain incomplete. OAuth state/PKCE/refresh/revoke tests do not exist because the OAuth connector foundation is missing. No real external account or third-party MCP service was used.
