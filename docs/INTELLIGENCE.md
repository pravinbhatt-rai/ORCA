# Phase 4 intelligence and routing

## Status

Phase 4 is implemented in its core local-first form. Routing and retrieval are deterministic and inspectable. The optional learned/local-model classifier, broad embedding-provider coverage, and full skill-script runtime are not implemented and are reported as such.

| Subsystem | Status | Evidence |
|---|---|---|
| Task understanding and deterministic routing | PARTIAL | `packages/daemon/src/intelligence.mjs: understandTask`, `routeIntelligently`; categories, deliverables, risks, tools, privacy and complexity are inferred locally. No optional LLM classifier is wired in. |
| Capability discovery | COMPLETE | `buildCapabilityRegistry` derives available capability records from executable registered tools; API inventory filters unavailable services. |
| Agent routing and explainability | PARTIAL | `routeIntelligently` applies availability, model, tool grant, specialist and BM25 constraints and returns a detailed decision. No learned routing model or human feedback loop is connected. |
| Memory search and access | PARTIAL | `searchMemories`, `memoryAccessible`, runtime context assembly; BM25, scope/expiry/sensitivity and credential checks exist. Multi-user/team ACL semantics are not available in the local single-user daemon. |
| Embeddings | PARTIAL | Ollama and OpenAI-compatible provider methods; model-version keyed records/reindexing. Other provider families and automatic model migration are not supported. |
| Skill files and lifecycle | PARTIAL | `skill-files.mjs` parses bundled `SKILL.md`; lifecycle APIs draft, review, activate, version, rollback and deactivate skills. Skill scripts, resource loading and progressive disclosure are not executed. |
| Evaluation | COMPLETE | `ROUTING_GOLDEN` and `/api/route/evaluate` persist deterministic classification/retrieval metrics. The small local golden set is not a production quality benchmark. |

## Findings

### INT-1 — No local model classifier

- **Source/function:** `packages/daemon/src/intelligence.mjs: understandTask`, `routeIntelligently`.
- **Behavior:** Rules and BM25 produce task category, capability, risk and agent scores.
- **Expected:** Optional local-model classification with confidence and explainable fallback.
- **Deficiency:** No model classification call is made. The route is hybrid deterministic/BM25 only.
- **Security:** Avoids transmitting task text, but lexical inference can misclassify sensitive or ambiguous tasks.
- **Dependencies:** Verified local model metadata and routing evaluation set.
- **Recommendation:** Add opt-in local classification behind a verified provider/model capability and retain deterministic policy gates.
- **Acceptance/tests:** Local model route reaches the selected agent only when the model verifies; classifier unavailable/error falls back; no remote call in local-only mode; golden metrics improve over baseline.

### INT-2 — Embedding providers and migration are limited

- **Source/function:** `packages/daemon/src/llm.mjs: OllamaProvider.embed`, `OpenAICompatProvider.embed`; `packages/daemon/src/intelligence.mjs: semanticSearch`.
- **Behavior:** Model-versioned vector records can be built and searched for supported embedding APIs.
- **Expected:** Explicit compatible model lifecycle, reindexing, dimensions and provider availability.
- **Deficiency:** Other families and automatic reindex-on-version-change are unsupported; semantic retrieval falls back to lexical results when unavailable.
- **Security:** Embedding provider selection can disclose memory text if the local-only boundary is relaxed.
- **Dependencies:** Provider contracts, secret store, memory ACL.
- **Recommendation:** Keep provider/model explicit, validate dimensions and retain ACL checks before embedding or retrieval.
- **Acceptance/tests:** Version changes never mix vector dimensions; revoked models cause safe lexical fallback; inaccessible memories are never embedded into request context.

### INT-3 — Skill execution remains instruction-only

- **Source/function:** `packages/daemon/src/skill-files.mjs: loadSkillDirectory`, `packages/daemon/src/runtime.mjs: skillInstructions` assembly.
- **Behavior:** Validated Markdown instruction bodies are loaded, versioned, and injected when selected.
- **Expected:** Progressive disclosure and capability-aware resource handling where supported.
- **Deficiency:** No skill code/script execution or resource API exists. Bundled/imported instructions alone cannot add capabilities.
- **Security:** Imported content is wrapped as untrusted; activation requires review. A future executable format needs sandboxing.
- **Dependencies:** Tool registry and policy engine.
- **Recommendation:** Keep skills declarative until a separately sandboxed execution contract is implemented.
- **Acceptance/tests:** Untrusted imports cannot activate or add tools; capability declarations must resolve to executable grants; version rollback restores exact content.

## API and verification

`GET /api/capabilities` lists executable capability mappings. `GET /api/route/evaluate` runs the checked-in deterministic/BM25/hybrid dataset and records output. Integration tests cover capability honesty, route explanations, lifecycle gating, memory access, embedding model versioning and semantic retrieval. See `packages/daemon/test/intelligence.test.mjs` and `packages/daemon/test/intelligence.integration.test.mjs`.
