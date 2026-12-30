# Demonstration workflows

These are reproducible task prompts and setup paths. Results depend on provider/model configuration, active agent/tool grants, and approvals. Do not use the deterministic mock provider to claim real-model quality. No demo recordings have been produced.

## A. Research and report

1. Configure Ollama or another verified provider and enable browser tools.
2. In New run, ask: `Research the current official guidance for <subject>. Use at least three primary sources, record their URLs and dates, identify disagreements, and produce a Markdown report with claims tied to sources.`
3. Inspect persisted sources under the run and verify the report's claims and links manually. ORCA source excerpt checks are not semantic fact verification.

## B. Coding and tests

1. Set `ORCHESTRA_WORKSPACE` to a disposable repository checkout.
2. Ask: `Inspect this repository, propose a minimal change for <issue>, implement it only after approval, run the existing tests, and report the changed files and test output.`
3. Review file-write and shell approvals, inspect the Git diff, and confirm the test command/output. Shell may fail closed if the host sandbox is unavailable.

## C. Data analysis

1. Put a small CSV inside the workspace.
2. Ask a data-analysis capable agent to validate columns, calculate summary statistics, show reproducible transformations, and save a Markdown/CSV artifact.
3. Verify values independently. Built-in file and workflow support does not imply spreadsheet/PDF generation or a domain-specific statistical validator.

## D. MCP retrieval

1. Add a trusted MCP server from the dashboard MCP page.
2. Test the connection, inspect discovered schemas and grant only the required read tool to the selected agent.
3. Ask for one bounded retrieval. Inspect the actual MCP tool event and returned evidence. A server being listed is not proof it is connected or granted.

## E. Multi-agent collaboration

The automated collaboration suite includes a deterministic fixture with three independent specialist workers, parallel groups, shared scoped messages/blackboard and an evaluated conditional branch: `packages/daemon/test/collaboration.integration.test.mjs`. This is verified fixture behavior, not a live-model demo. To try it interactively, configure a verified tool-calling model, choose a request that requires independent research, implementation and review, then inspect the collaboration graph and event trace. The route may choose fewer workers; no guaranteed three-agent user workflow is currently shipped.

## F. Local inference

Follow `docs/LOCAL_MODEL_GUIDE.md`, select the Ollama native profile, verify capabilities, enable local-only mode, and run a workspace task. Inspect the run/provider details to confirm the actual selected local profile. Ollama availability and installed weights are environment-dependent; no cloud API key is required.

## First task

After setup, a low-risk smoke task is `List the top-level workspace files and summarize the project README without changing files.` Check run status and agent/model details rather than relying only on the final prose.
