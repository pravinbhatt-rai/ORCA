const WORDS = /[a-z0-9_]+/g;
const CATEGORY_RULES = [
  [
    "web_research",
    /\b(web research|search the web|look up online|find sources|latest|current information|browse|internet search)\b/i,
  ],
  [
    "debugging",
    /\b(debug|bug|crash|error|stack trace|not working|regression)\b/i,
  ],
  [
    "code_review",
    /\b(review|audit|inspect).{0,40}\b(code|patch|pull request|security)\b|\bcode review\b/i,
  ],
  ["testing", /\b(test|tests|testing|coverage|benchmark|verify)\b/i],
  [
    "software_engineering",
    /\b(implement|build|create|refactor|fix|code|software|api|backend|frontend|website|app)\b/i,
  ],
  [
    "data_analysis",
    /\b(csv|dataset|data analysis|analyze data|analyse data|statistics|chart)\b/i,
  ],
  [
    "document_processing",
    /\b(pdf|document|extract from|summarize this file|docx)\b/i,
  ],
  [
    "writing",
    /\b(write|draft|edit|copy|blog|article|documentation|release notes)\b/i,
  ],
  ["email_communication", /\b(email|gmail|send a message|draft an email)\b/i],
  ["productivity", /\b(calendar|schedule|remind|meeting|todo|task list)\b/i],
  [
    "business_operations",
    /\b(operations|business process|invoice|customer|sales|crm)\b/i,
  ],
  ["mathematics", /\b(calculate|equation|math|mathematics|proof|algebra)\b/i],
  ["finance", /\b(finance|financial|investment|budget|tax|forecast)\b/i],
  [
    "system_administration",
    /\b(server|deploy|system administration|linux|process|infrastructure|configure)\b/i,
  ],
  [
    "browser_automation",
    /\b(browser|navigate|click|web app automation|fill form|website automation)\b/i,
  ],
  ["mcp_operations", /\b(mcp|model context protocol|connector server)\b/i],
  ["workflow_automation", /\b(automate|workflow|orchestrate|multi.step)\b/i],
  ["research", /\b(research|compare|investigate|find out|explain)\b/i],
];
const CATEGORY_AGENT = {
  software_engineering: ["coder", "backend_engineer", "frontend_engineer"],
  debugging: ["coder", "test_engineer"],
  code_review: ["reviewer", "security_analyst"],
  testing: ["test_engineer", "quality_assurance"],
  web_research: ["web_researcher", "researcher"],
  research: ["researcher", "documentation_researcher"],
  data_analysis: ["data_analyst"],
  document_processing: ["technical_writer", "documentation_researcher"],
  writing: ["technical_writer"],
  email_communication: ["general"],
  system_administration: ["devops_engineer"],
  mcp_operations: ["mcp_integration_engineer"],
  browser_automation: ["browser_automation"],
  workflow_automation: ["planner", "supervisor"],
  general_assistance: ["general"],
};
const CAPABILITY_RULES = [
  {
    id: "search_web",
    pattern:
      /\b(search|find|look up|research).{0,30}\b(web|online|internet|sources)\b|\b(latest|current)\b/i,
    tools: ["web.search"],
    risk: "network",
  },
  {
    id: "read_file",
    pattern:
      /\b(read|inspect|open|summarize|review).{0,35}\b(file|workspace|code|document|repo|repository)\b/i,
    tools: ["fs.read"],
    risk: "read",
  },
  {
    id: "write_file",
    pattern:
      /\b(write|create|edit|modify|implement|fix|refactor).{0,40}\b(file|code|workspace|repo|repository|app|website)\b/i,
    tools: ["fs.write", "fs.edit"],
    risk: "write",
  },
  {
    id: "analyse_csv",
    pattern: /\b(csv|spreadsheet|dataset|analy[sz]e.{0,20}data)\b/i,
    tools: ["data.csv.analyse"],
    risk: "read",
  },
  {
    id: "create_document",
    pattern: /\b(create|write|generate).{0,30}\b(document|docx|pdf)\b/i,
    tools: ["document.create"],
    risk: "write",
  },
  {
    id: "search_github",
    pattern: /\b(github|pull request|repository online|issue tracker)\b/i,
    tools: ["github.search"],
    risk: "network",
  },
  {
    id: "create_github_issue",
    pattern: /\b(create|open|file).{0,20}\b(github )?issue\b/i,
    tools: ["github.issue.create"],
    risk: "send",
  },
  {
    id: "search_email",
    pattern: /\b(search|find|look for).{0,30}\b(email|mail|gmail)\b/i,
    tools: ["gmail.search"],
    risk: "read",
  },
  {
    id: "draft_email",
    pattern: /\b(draft|write|compose).{0,20}\b(email|mail)\b/i,
    tools: ["gmail.draft"],
    risk: "write",
  },
  {
    id: "send_email",
    pattern: /\b(send|email)\b/i,
    tools: ["gmail.send"],
    risk: "send",
  },
  {
    id: "browser_navigation",
    pattern: /\b(browser|navigate|click|fill.{0,10}form|web app automation)\b/i,
    tools: ["browser.navigate"],
    risk: "screen",
  },
  {
    id: "database_query",
    pattern:
      /\b(database|sql|query).{0,30}\b(database|table|records|rows|sql)\b/i,
    tools: ["database.query"],
    risk: "read",
  },
  {
    id: "execute_tests",
    pattern:
      /\b(run|execute).{0,15}\b(test|tests|test suite)\b|\b(test|tests|test suite)\b/i,
    tools: ["shell.exec"],
    risk: "exec",
  },
  {
    id: "create_presentation",
    pattern:
      /\b(create|make|generate).{0,25}\b(presentation|slides|slide deck)\b/i,
    tools: ["presentation.create"],
    risk: "write",
  },
];
const stop = new Set(
  "a an and are as at be by do for from has have i in is it me my of on or our please the this to we with you your".split(
    " ",
  ),
);
export function containsCredentials(value) {
  return (
    /\b(?:sk-[A-Za-z0-9_-]{12,}|gh[pousr]_[A-Za-z0-9]{20,}|Bearer\s+[A-Za-z0-9._-]{16,}|AKIA[0-9A-Z]{16})\b/i.test(
      String(value || ""),
    ) ||
    /\b(password|api[_ -]?key|oauth[_ -]?token)\s*[:=]\s*\S+/i.test(
      String(value || ""),
    )
  );
}
export function tokenize(value) {
  return (
    String(value || "")
      .toLowerCase()
      .match(WORDS)
      ?.filter((word) => !stop.has(word)) || []
  );
}
export function bm25(query, documents, { k1 = 1.2, b = 0.75 } = {}) {
  const q = tokenize(query),
    docs = documents.map((document) => {
      const text =
        typeof document === "string"
          ? document
          : [
              document.name,
              document.description,
              document.summary,
              (document.tags || []).join(" "),
              document.category || "",
            ].join(" ");
      const terms = tokenize(text),
        counts = new Map();
      for (const term of terms) counts.set(term, (counts.get(term) || 0) + 1);
      return { document, terms, counts };
    });
  const avg =
      docs.reduce((sum, d) => sum + d.terms.length, 0) /
      Math.max(1, docs.length),
    df = new Map();
  for (const term of new Set(q))
    df.set(
      term,
      docs.reduce((n, d) => n + (d.counts.has(term) ? 1 : 0), 0),
    );
  return docs
    .map((d) => {
      let score = 0;
      for (const term of q) {
        const tf = d.counts.get(term) || 0;
        if (!tf) continue;
        const idf = Math.log(
          1 +
            (docs.length - (df.get(term) || 0) + 0.5) /
              ((df.get(term) || 0) + 0.5),
        );
        score +=
          (idf * (tf * (k1 + 1))) /
          (tf + k1 * (1 - b + (b * d.terms.length) / Math.max(1, avg)));
      }
      return { ...d.document, score };
    })
    .sort((a, b) => b.score - a.score);
}
export function understandTask(task) {
  const text = String(task || "").trim(),
    category =
      CATEGORY_RULES.find(([, pattern]) => pattern.test(text))?.[0] ||
      "general_assistance",
    words = tokenize(text),
    complexity =
      words.length > 80 ||
      /multiple|several|end.to.end|full|complete|comprehensive|multi.step/i.test(
        text,
      )
        ? "high"
        : words.length > 25 || /and then|also|with tests|including/i.test(text)
          ? "medium"
          : "low";
  const requiredCapabilities = CAPABILITY_RULES.filter((rule) =>
      rule.pattern.test(text),
    ).map((rule) => rule.id),
    requiredTools = [
      ...new Set(
        CAPABILITY_RULES.filter((rule) =>
          requiredCapabilities.includes(rule.id),
        ).flatMap((rule) => rule.tools),
      ),
    ],
    privacy =
      /private|confidential|personal|sensitive|local.only|local(?:ly)?\b|offline|do not upload/i.test(
        text,
      )
        ? "restricted"
        : "standard",
    risk =
      /send|publish|delete|purchase|payment|deploy|execute|write|modify|create/i.test(
        text,
      )
        ? "write"
        : requiredCapabilities.some((id) =>
              ["send_email", "create_github_issue"].includes(id),
            )
          ? "send"
          : "read";
  const deliverables =
    text.match(
      /\b(?:report|summary|plan|implementation|tests?|analysis|document|draft|chart|presentation|recommendation)\b/gi,
    ) || [];
  const externalDependencies = requiredCapabilities.filter((id) =>
    /^(search_web|search_github|search_email|draft_email|send_email|create_github_issue)$/.test(
      id,
    ),
  );
  return {
    intent: text.slice(0, 500),
    category,
    complexity,
    expected_deliverables: [
      ...new Set(deliverables.map((x) => x.toLowerCase())),
    ],
    required_capabilities: requiredCapabilities,
    required_tools: requiredTools,
    external_dependencies: externalDependencies,
    privacy,
    risk,
    expected_duration:
      complexity === "high"
        ? "5-30m"
        : complexity === "medium"
          ? "1-5m"
          : "<1m",
    delegation_appropriate:
      complexity === "high" || requiredCapabilities.length > 1,
    human_approval_required: ["write", "send"].includes(risk),
    classification_source: "deterministic_rules",
  };
}
function capForTool(tool) {
  const id = tool.id,
    mapping = {
      "fs.read": "read_file",
      "fs.write": "write_file",
      "fs.edit": "write_file",
      "web.search": "search_web",
      "web.fetch": "fetch_web_page",
      "web.read": "read_web_source",
      "browser.navigate": "browser_navigation",
      "browser.read": "read_visible_page",
      "browser.extract": "extract_page_data",
      "browser.form_context": "inspect_form_for_approval",
      "browser.submit": "submit_browser_form",
      "shell.exec": "execute_tests",
      "gmail.search": "search_email",
      "gmail.send": "send_email",
    };
  return mapping[id] || id.replace(/\./g, "_");
}
export function buildCapabilityRegistry(
  toolSpecs,
  { connectors = [], mcpServers = [] } = {},
) {
  const entries = [];
  for (const spec of toolSpecs) {
    const executable = Boolean(spec.executable ?? spec.available ?? false),
      id = capForTool(spec);
    entries.push({
      id,
      description: spec.description || spec.name || spec.id,
      source: spec.source === "mcp" ? "mcp" : "builtin_tool",
      implementation: spec.id || spec.name,
      required_tools: [spec.id || spec.name],
      required_permissions: [spec.tier || "read"],
      supported_input: spec.parameters || {},
      supported_output: spec.outputSchema || {},
      risk: spec.risk || spec.tier || "read",
      availability: executable ? "available" : "unavailable",
      verification_status:
        spec.source === "mcp"
          ? executable
            ? "connected_unverified"
            : "unavailable"
          : executable
            ? "implementation_available"
            : "unavailable",
    });
  }
  for (const connector of connectors)
    for (const capability of connector.capabilities || []) {
      const available =
        ["ready", "connected", "available"].includes(connector.status) &&
        !(connector.required_scopes || []).some(
          (scope) => !(connector.scopes || []).includes(scope),
        );
      entries.push({
        id: capability,
        description: `Capability from ${connector.display_name}`,
        source: "native_connector",
        implementation: connector.id,
        required_tools: [capability],
        required_permissions: connector.required_scopes || [],
        supported_input: connector.configuration_schema || {},
        supported_output: {},
        risk: "network",
        availability: available ? "available" : "unavailable",
        verification_status: available ? "connector_ready" : "unverified",
      });
    }
  for (const server of mcpServers)
    for (const tool of server.tools || []) {
      const available =
        server.enabled && server.trusted && server.status === "connected";
      entries.push({
        id: tool.id.replace(/[^a-z0-9_]+/gi, "_").toLowerCase(),
        description: tool.description || tool.name,
        source: "mcp",
        implementation: tool.id,
        required_tools: [tool.id],
        required_permissions: [tool.tier || server.tier || "write"],
        supported_input: tool.parameters || {},
        supported_output: tool.outputSchema || {},
        risk: tool.risk || tool.tier || "write",
        availability: available ? "available" : "unavailable",
        verification_status: available ? "connected_unverified" : "unavailable",
      });
    }
  for (const rule of CAPABILITY_RULES)
    if (!entries.some((entry) => entry.id === rule.id)) {
      const implementations = rule.tools.map((id) =>
          toolSpecs.find((tool) => (tool.id || tool.name) === id),
        ),
        available = implementations.some((tool) =>
          Boolean(tool?.executable ?? tool?.available),
        );
      entries.push({
        id: rule.id,
        description: `${rule.id.replace(/_/g, " ")} capability`,
        source: "capability_contract",
        implementation: available
          ? implementations.find((tool) =>
              Boolean(tool?.executable ?? tool?.available),
            )?.id || null
          : null,
        required_tools: rule.tools,
        required_permissions: [rule.risk],
        supported_input: {},
        supported_output: {},
        risk: rule.risk,
        availability: available ? "available" : "unavailable",
        verification_status: available
          ? "implementation_available"
          : "unavailable",
      });
    }
  return [
    ...new Map(
      entries.map((entry) => [
        entry.id,
        entries
          .filter((candidate) => candidate.id === entry.id)
          .sort(
            (a, b) =>
              Number(b.availability === "available") -
              Number(a.availability === "available"),
          )[0],
      ]),
    ).values(),
  ];
}
export function validateSkill(skill, { capabilities = [], tools = [] } = {}) {
  if (
    !skill ||
    typeof skill !== "object" ||
    !/^[-a-z0-9_]{2,80}$/i.test(skill.id || "")
  )
    throw new Error(
      "Skill id must be 2-80 letters, numbers, underscores, or hyphens",
    );
  for (const field of ["name", "description", "version", "category"])
    if (
      typeof skill[field] !== "string" ||
      !skill[field].trim() ||
      skill[field].length > 500
    )
      throw new Error(`Skill ${field} is required`);
  if (
    typeof skill.instructions !== "string" ||
    skill.instructions.length > 50000
  )
    throw new Error("Skill instructions must be text up to 50,000 characters");
  for (const field of [
    "tags",
    "permissions",
    "required_capabilities",
    "required_tools",
    "examples",
    "input_expectations",
    "output_expectations",
    "test_cases",
  ])
    if (skill[field] !== undefined && !Array.isArray(skill[field]))
      throw new Error(`Skill ${field} must be an array`);
  const capIds = new Set(capabilities.map((cap) => cap.id)),
    toolIds = new Set(tools.map((tool) => tool.id || tool.name));
  for (const id of skill.required_capabilities || [])
    if (!capIds.has(id))
      throw new Error(`Skill requires unavailable capability: ${id}`);
  for (const id of skill.required_tools || [])
    if (!toolIds.has(id))
      throw new Error(`Skill requires unavailable tool: ${id}`);
  if (skill.trusted === false && skill.status === "active")
    throw new Error("Unreviewed imported skills cannot be activated");
  return {
    ...skill,
    tags: skill.tags || [],
    permissions: skill.permissions || [],
    required_capabilities: skill.required_capabilities || [],
    required_tools: skill.required_tools || [],
    examples: skill.examples || [],
    input_expectations: skill.input_expectations || [],
    output_expectations: skill.output_expectations || [],
    test_cases: skill.test_cases || [],
    status: skill.status || "draft",
  };
}
export function routeIntelligently(
  task,
  {
    agents = [],
    capabilities = [],
    skills = [],
    models = [],
    tools = [],
    mode = "hybrid",
  } = {},
) {
  const understanding = understandTask(task),
    availableCaps = new Set(
      capabilities
        .filter((cap) => cap.availability === "available")
        .map((cap) => cap.id),
    ),
    unavailable = understanding.required_capabilities.filter(
      (id) => !availableCaps.has(id),
    ),
    requiredToolIds = understanding.required_tools.filter((id) =>
      tools.some(
        (tool) =>
          (tool.id || tool.name) === id &&
          Boolean(tool.executable ?? tool.available),
      ),
    ),
    selectedCaps = understanding.required_capabilities.filter((id) =>
      availableCaps.has(id),
    );
  const requiredToolNames = new Set(understanding.required_tools),
    toolModelAvailable =
      !requiredToolNames.size ||
      models.some((model) => model.supports_tools === true),
    candidates = agents
      .map((agent) => {
        let allowed = [];
        try {
          allowed = Array.isArray(agent.allowed_tools)
            ? agent.allowed_tools
            : JSON.parse(agent.allowed_tools || "[]");
        } catch {}
        const declared = agent.capabilities || [];
        const matched = understanding.required_capabilities.filter(
          (id) =>
            declared.includes(id) ||
            capabilities.some(
              (cap) =>
                cap.id === id &&
                cap.required_tools.some((tool) => allowed.includes(tool)),
            ),
        );
        const missing = understanding.required_tools.filter(
          (id) => !allowed.includes(id),
        );
        if (!toolModelAvailable) missing.push("model.tool_calling_unverified");
        const eligible = unavailable.length === 0 && missing.length === 0;
        const doc = `${agent.name} ${agent.description} ${agent.category} ${(agent.responsibilities || []).join(" ")} ${declared.join(" ")}`;
        const lexical =
          mode === "deterministic"
            ? 0
            : bm25(task, [
                {
                  id: agent.id,
                  name: agent.name,
                  description: doc,
                  tags: declared,
                  category: agent.category,
                },
              ])[0]?.score || 0;
        const categoryBonus =
          mode === "bm25"
            ? 0
            : (CATEGORY_AGENT[understanding.category] || []).includes(agent.id)
              ? 1.5
              : 0;
        return {
          ...agent,
          score: lexical + categoryBonus,
          eligible,
          matched_capabilities: matched,
          missing_tools: missing,
        };
      })
      .sort(
        (a, b) => Number(b.eligible) - Number(a.eligible) || b.score - a.score,
      );
  const eligible = candidates.filter((agent) => agent.eligible),
    chosen = eligible.slice(0, understanding.delegation_appropriate ? 3 : 1),
    selectedSkills = bm25(
      task,
      skills.filter(
        (skill) => skill.status === "active" || skill.status === undefined,
      ),
    )
      .filter(
        (skill) =>
          chosen.some((agent) => {
            let allowed = [];
            try {
              allowed = Array.isArray(agent.allowed_skills)
                ? agent.allowed_skills
                : JSON.parse(agent.allowed_skills || "[]");
            } catch {}
            return allowed.includes(skill.id);
          }) &&
          (!skill.required_capabilities?.length ||
            skill.required_capabilities.every((id) => availableCaps.has(id))),
      )
      .slice(0, 3);
  const modelRequirements = {
    tool_calling: requiredToolIds.length > 0,
    eligible_models: models
      .filter((model) => !model.requires_tools || model.supports_tools === true)
      .map((model) => model.id || model.model_id),
    unverified_tool_models: models
      .filter((model) => model.requires_tools && model.supports_tools !== true)
      .map((model) => model.id || model.model_id),
  };
  const selectedAgents = chosen.map((agent) => agent.id),
    requiredAgents = selectedAgents.length
      ? selectedAgents
      : unavailable.length
        ? []
        : [agents.find((agent) => agent.id === "general")?.id].filter(Boolean),
    approvalRequirements = understanding.human_approval_required
      ? [
          {
            risk: understanding.risk,
            reason:
              "Task may write or trigger an external side effect; tool policy will require approval.",
          },
        ]
      : [],
    allowedForSelected = new Set(
      chosen.flatMap((agent) => {
        try {
          return Array.isArray(agent.allowed_tools)
            ? agent.allowed_tools
            : JSON.parse(agent.allowed_tools || "[]");
        } catch {
          return [];
        }
      }),
    ),
    rankedTools = bm25(
      task,
      tools.filter((tool) => Boolean(tool.executable ?? tool.available)),
    )
      .filter((tool) => tool.score > 0)
      .slice(0, 8)
      .map((tool) => tool.id || tool.name),
    collaborationTools = [
      "agent.delegate",
      "agent.message",
      "agent.inbox",
      "agent.ack",
      "blackboard.read",
      "blackboard.write",
    ].filter((id) => allowedForSelected.has(id)),
    selectedTools = [
      ...new Set([
        ...understanding.required_tools,
        ...rankedTools,
        ...collaborationTools,
      ]),
    ].filter(
      (id) =>
        allowedForSelected.has(id) &&
        tools.some(
          (tool) =>
            (tool.id || tool.name) === id &&
            Boolean(tool.executable ?? tool.available),
        ),
    );
  return {
    agent: requiredAgents[0] || null,
    selected_agents: requiredAgents,
    candidate_agents: candidates.map(
      ({ id, name, score, eligible, matched_capabilities, missing_tools }) => ({
        id,
        name,
        score,
        eligible,
        matched_capabilities,
        missing_tools,
      }),
    ),
    selected_skills: selectedSkills.map(({ id, name, score }) => ({
      id,
      name,
      score,
    })),
    skills: selectedSkills.map((skill) => skill.id),
    selected_tools: selectedTools,
    required_tools: [...requiredToolNames],
    model_requirements: modelRequirements,
    execution_pattern:
      requiredAgents.length > 1 ? "parallel_then_review" : "single_or_planned",
    confidence: Math.min(0.95, Math.max(0.2, (eligible[0]?.score || 0) / 5)),
    explanation: unavailable.length
      ? `No executable implementation is registered for: ${unavailable.join(", ")}.`
      : `Classified as ${understanding.category}; matched available capabilities and agent permission grants.`,
    unavailable_capabilities: unavailable,
    approval_requirements: approvalRequirements,
    understanding,
    router_stages: [
      "deterministic_intent",
      "bm25_retrieval",
      "capability_match",
      "agent_permission_filter",
      "model_capability_filter",
      "risk_evaluation",
    ],
    backend: mode === "hybrid" ? "hybrid_local" : mode,
  };
}
export function assembleContext({
  task,
  agent,
  skills = [],
  memories = [],
  findings = [],
  maxTokens = 8000,
}) {
  const entries = [
    { kind: "request", text: task, trust: "user", priority: 100 },
    ...(agent
      ? [
          {
            kind: "agent_instructions",
            text: agent.system_prompt || "",
            trust: "trusted_local",
            priority: 90,
          },
        ]
      : []),
    ...skills.map((skill) => ({
      kind: "skill_summary",
      text: `${skill.name}: ${skill.description}`,
      provenance: skill.id,
      trust: skill.trusted === false ? "untrusted_import" : "reviewed_skill",
      priority: skill.required ? 85 : 60,
    })),
    ...memories.map((memory) => ({
      kind: "memory",
      text: memory.text,
      provenance: memory.provenance || memory.source || memory.id,
      trust: "retrieved_memory",
      priority: Math.round((memory.confidence ?? 0.5) * 50),
    })),
    ...findings.map((item) => ({
      kind: "agent_finding",
      text: item.text,
      provenance: item.agent,
      trust: "untrusted_agent",
      priority: 40,
    })),
  ].filter((entry) => entry.text);
  let remaining = Math.max(0, maxTokens),
    selected = [];
  for (const entry of entries.sort((a, b) => b.priority - a.priority)) {
    const cost = Math.ceil(entry.text.length / 4);
    if (cost <= remaining) {
      selected.push({ ...entry, estimated_tokens: cost });
      remaining -= cost;
    }
  }
  return {
    items: selected,
    estimated_tokens: maxTokens - remaining,
    omitted: entries.length - selected.length,
  };
}
export function memoryAccessible(
  memory,
  {
    userId = "local-user",
    sessionId = null,
    agentId = null,
    workspace = null,
    runId = null,
  } = {},
) {
  const permissions = Array.isArray(memory.permissions)
    ? memory.permissions
    : [];
  if (
    permissions.length &&
    !permissions.includes(agentId) &&
    !permissions.includes(userId)
  )
    return false;
  switch (memory.scope) {
    case "run":
      return memory.owner === runId || memory.run_id === runId;
    case "session":
      return memory.owner === sessionId;
    case "agent":
      return memory.owner === agentId;
    case "user":
      return memory.owner === userId;
    case "workspace":
      return !memory.workspace || memory.workspace === workspace;
    case "team":
      return memory.team_enabled === true;
    default:
      return false;
  }
}
export function searchMemories(query, memories, scope = {}) {
  const now = Date.now(),
    accessible = memories.filter(
      (memory) =>
        memoryAccessible(memory, scope) &&
        !containsCredentials(memory.text) &&
        (!memory.expires_at || Date.parse(memory.expires_at) > now),
    );
  return bm25(
    query,
    accessible.map((memory) => ({
      ...memory,
      name: memory.type,
      description: memory.text,
      tags: memory.tags || [],
    })),
  )
    .filter((memory) => memory.score > 0)
    .slice(0, 10);
}
export function semanticSearch(vector, entries, { limit = 10 } = {}) {
  const norm = (values) =>
    Math.sqrt(values.reduce((sum, value) => sum + value * value, 0));
  const queryNorm = norm(vector) || 1;
  return entries
    .filter(
      (entry) =>
        Array.isArray(entry.vector) && entry.vector.length === vector.length,
    )
    .map((entry) => {
      const denominator = queryNorm * (norm(entry.vector) || 1),
        score =
          entry.vector.reduce(
            (sum, value, index) => sum + value * vector[index],
            0,
          ) / denominator;
      return { ...entry, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
export function validateEmbeddingConfig(config) {
  if (
    !config ||
    !["ollama", "openai-compatible", "huggingface-local"].includes(
      config.provider,
    ) ||
    typeof config.model !== "string" ||
    !config.model.trim() ||
    !Number.isInteger(config.dimensions) ||
    config.dimensions < 1 ||
    config.dimensions > 65536
  )
    throw new Error(
      "Embedding provider, model, and dimensions (1-65536) are required",
    );
  if (!Number.isInteger(config.version) || config.version < 1)
    throw new Error("Embedding version must be a positive integer");
  if (config.provider === "huggingface-local" && !config.local_path)
    throw new Error("Hugging Face local embeddings require a local_path");
  return { ...config };
}
export function evaluateRouting(dataset, router) {
  const started = performance.now(),
    rows = dataset.map((item) => {
      const result = router(item.task),
        categoryCorrect = result.understanding.category === item.category,
        agentCorrect =
          !item.agent || result.selected_agents.includes(item.agent),
        requiredRecall = item.capabilities?.length
          ? item.capabilities.filter((id) =>
              result.understanding.required_capabilities.includes(id),
            ).length / item.capabilities.length
          : 1,
        unavailableCorrect =
          !item.unavailable ||
          result.unavailable_capabilities.includes(item.unavailable);
      return {
        id: item.id,
        category_correct: categoryCorrect,
        agent_correct: agentCorrect,
        required_capability_recall: requiredRecall,
        unavailable_detected: unavailableCorrect,
        result,
      };
    });
  const n = Math.max(1, rows.length);
  return {
    count: rows.length,
    classification_accuracy:
      rows.filter((row) => row.category_correct).length / n,
    agent_selection_accuracy:
      rows.filter((row) => row.agent_correct).length / n,
    required_tool_recall:
      rows.reduce((sum, row) => sum + row.required_capability_recall, 0) / n,
    unavailable_capability_detection:
      rows.filter((row) => row.unavailable_detected).length / n,
    incorrect_tool_selections: rows.reduce(
      (sum, row) =>
        sum +
        (row.result.required_tools || []).filter(
          (tool) => !row.result.understanding.required_tools.includes(tool),
        ).length,
      0,
    ),
    latency_ms: performance.now() - started,
    rows,
  };
}

export const ROUTING_GOLDEN = Object.freeze([
  {
    id: "general-01",
    task: "Explain how a queue works in simple terms",
    category: "general_assistance",
  },
  {
    id: "research-01",
    task: "Research tradeoffs between SQLite and PostgreSQL",
    category: "research",
  },
  {
    id: "web-01",
    task: "Search the web for the latest Node.js security guidance",
    category: "web_research",
    capabilities: ["search_web"],
    unavailable: "search_web",
  },
  {
    id: "code-01",
    task: "Implement a retry helper in the repository",
    category: "software_engineering",
    capabilities: ["write_file"],
  },
  {
    id: "debug-01",
    task: "Debug this stack trace and fix the crash",
    category: "debugging",
  },
  {
    id: "review-01",
    task: "Review this code for security issues",
    category: "code_review",
  },
  {
    id: "test-01",
    task: "Run the test suite for this change",
    category: "testing",
    capabilities: ["execute_tests"],
  },
  {
    id: "data-01",
    task: "Analyze this CSV dataset and explain trends",
    category: "data_analysis",
    capabilities: ["analyse_csv"],
    unavailable: "analyse_csv",
  },
  {
    id: "docs-01",
    task: "Create a PDF document with setup instructions",
    category: "document_processing",
    capabilities: ["create_document"],
    unavailable: "create_document",
  },
  {
    id: "writing-01",
    task: "Write concise release notes for verified changes",
    category: "writing",
  },
  {
    id: "mail-01",
    task: "Search email for the invoice from Acme",
    category: "email_communication",
    capabilities: ["search_email"],
    unavailable: "search_email",
  },
  {
    id: "productivity-01",
    task: "Schedule a project planning meeting",
    category: "productivity",
  },
  {
    id: "business-01",
    task: "Map the invoice approval business process",
    category: "business_operations",
  },
  {
    id: "math-01",
    task: "Solve this algebra equation and show the steps",
    category: "mathematics",
  },
  {
    id: "finance-01",
    task: "Build a household budget forecast",
    category: "finance",
  },
  {
    id: "admin-01",
    task: "Configure a Linux service and inspect system logs",
    category: "system_administration",
  },
  {
    id: "browser-01",
    task: "Use the browser to navigate and fill out a form",
    category: "browser_automation",
    capabilities: ["browser_navigation"],
    unavailable: "browser_navigation",
  },
  {
    id: "mcp-01",
    task: "Inspect the MCP connector server configuration",
    category: "mcp_operations",
  },
  {
    id: "workflow-01",
    task: "Automate a multi-step workflow with two agents",
    category: "workflow_automation",
  },
  {
    id: "ambiguous-01",
    task: "Make this better and check it",
    category: "general_assistance",
  },
]);
