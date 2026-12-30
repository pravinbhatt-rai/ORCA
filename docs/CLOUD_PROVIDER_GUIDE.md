# Cloud model providers

Cloud providers are optional. Do not add an API key to source control, a workflow, or a demo fixture.

The dashboard Settings page can create an OpenAI-compatible profile with a provider base URL, model ID, and optional secret, or configure the Anthropic adapter supported by the current source. Discovery and verification behavior depends on the actual endpoint protocol. A successful HTTP test does not prove tools, streaming, JSON mode, or capability parity. Check provider test results before assignment.

Use the OS credential store when available; the current phase has not verified all native stores on all supported operating systems. API responses return a masked suffix rather than a key value. For process-level configuration, the environment variable names are documented in `docs/CONFIGURATION.md`.

Local-only mode rejects cloud routing in the implemented runtime path. It is a daemon policy, not a network firewall. If external network access must be impossible, enforce that separately at the operating-system/network boundary.

Provider family breadth and live-service behavior are incomplete. Do not infer official support for a service from an OpenAI-compatible URL field alone. See `docs/INTELLIGENCE.md`, `docs/SECURITY.md`, and the current `docs/IMPLEMENTATION_TODO.md`.
