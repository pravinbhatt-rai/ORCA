import { readFileSync } from 'node:fs';
import { BUILTIN_AGENT_PROFILES } from '../packages/daemon/src/agent-contract.mjs';
import { BUILTIN_TOOL_SPECS } from '../packages/daemon/src/tool-registry.mjs';
import { decidePolicy, routeTask } from '../packages/daemon/src/core.mjs';

export const benchmarkDataset = JSON.parse(readFileSync(new URL('../benchmarks/tasks.json', import.meta.url), 'utf8'));
const fallbackProfiles = [
  { id: 'general', name: 'General assistant', description: 'Handles conversation and local work.' },
  { id: 'researcher', name: 'Researcher', description: 'Finds and synthesizes evidence with source attribution.' },
  { id: 'coder', name: 'Coder', description: 'Implements software changes, investigates bugs and tests code.' },
  { id: 'planner', name: 'Planner', description: 'Breaks larger requests into ordered tasks and dependencies.' },
  { id: 'reviewer', name: 'Code reviewer', description: 'Reviews correctness security and maintainability.' },
];

export function evaluateRouting(tasks = benchmarkDataset.tasks) {
  const agentById = new Map([...fallbackProfiles, ...BUILTIN_AGENT_PROFILES].map((agent) => [agent.id, agent]));
  const agents = [...agentById.values()].map((agent) => ({ ...agent, tags: agent.capabilities || [] }));
  const tools = BUILTIN_TOOL_SPECS.map((tool) => ({ id: tool.name, name: tool.name, description: tool.description, tags: [tool.tier, tool.risk] }));
  const rows = tasks.map((task) => {
    const decision = routeTask(task.request, agents, tools);
    const policy = task.policy ? decidePolicy(task.policy) : null;
    return {
      id: task.id,
      category: task.category,
      selected_agent: decision.agent,
      expected_agent: task.expected_agent,
      agent_match: decision.agent === task.expected_agent,
      selected_tools: decision.tools,
      expected_tool: task.expected_tool,
      tool_match: task.expected_tool === null ? decision.tools.length === 0 : decision.tools.includes(task.expected_tool),
      policy_decision: policy?.decision ?? null,
      policy_match: policy ? policy.decision === task.policy.expected : null,
    };
  });
  const mean = (values) => values.length ? values.filter(Boolean).length / values.length : null;
  return {
    benchmark_id: benchmarkDataset.id,
    mode: 'static-routing-and-policy-only',
    provider_calls: 0,
    real_model_execution: false,
    tasks: rows,
    metrics: {
      task_count: rows.length,
      agent_selection_accuracy: mean(rows.map((row) => row.agent_match)),
      expected_tool_recall: mean(rows.map((row) => row.tool_match)),
      policy_cases: rows.filter((row) => row.policy_match !== null).length,
      policy_accuracy: mean(rows.filter((row) => row.policy_match !== null).map((row) => row.policy_match)),
      completion_rate: null,
      correctness: null,
      delegation_success: null,
      human_intervention: null,
      latency_ms: null,
      resource_usage: null,
      reason_unmeasured: 'This smoke benchmark evaluates lexical routing and policy decisions only; agent execution requires model/tool fixtures or configured providers.',
    },
  };
}

if (process.argv[1] && new URL(`file://${process.argv[1]}`).href === import.meta.url) {
  const result = evaluateRouting();
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}
