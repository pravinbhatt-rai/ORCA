---
id: code-review
name: Code review
description: Review changes for correctness, security, regressions, and maintainability.
version: 1.0.0
category: software_engineering
tags: ["review", "code", "security", "regression"]
permissions: ["read"]
required_capabilities: []
required_tools: ["fs.read", "git.diff"]
examples: []
input_expectations: ["A change, repository, or review target"]
output_expectations: ["Actionable findings with evidence and severity"]
test_cases: [{"input":"review a patch","expected":"findings cite files and behavior"}]
---
Inspect the change and its callers. Trace success and failure paths. Report only actionable findings, ordered by impact, with exact file and evidence. Do not claim tests or behavior you did not observe.
