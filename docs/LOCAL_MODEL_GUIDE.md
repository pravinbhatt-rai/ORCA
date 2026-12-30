# Local model setup with Ollama

1. Install Ollama using its official installer and start its local service.
2. Pull a model, for example `ollama pull qwen2.5:7b`. Model choice and RAM requirements depend on the machine; ORCA does not install weights.
3. Run `node bin/orca.mjs doctor`. This checks `http://127.0.0.1:11434/api/version`; it does not confirm tool-call quality.
4. Open ORCA Settings → Add provider. Choose **Ollama native**, base URL `http://127.0.0.1:11434`, and the exact installed model identifier.
5. Discover models. The adapter uses `/api/tags`, `/api/show`, `/api/chat`, `/api/ps`, `/api/version`, and `/api/embed` as implemented.
6. Run the capability verification from the UI before expecting agent tool calls. Provider-declared `tools` metadata is marked unverified; do not confuse discovery with a successful task.
7. Set the default model and enable local-only mode if ORCA should reject remote profiles.
8. Start with a read-only workspace question, inspect the actual provider/model on the run, then test a bounded tool action and review its approval.

No cloud key is needed. The default provider remains the deterministic mock until a real profile is selected. A successful health check alone does not prove model correctness, context size, tool-call reliability, or performance. Model comparison against ORCA workloads is not yet implemented; see `docs/QUALITY_ENGINEERING.md`.
