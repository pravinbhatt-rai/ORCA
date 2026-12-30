const migrations = [
  {
    version: 1,
    apply(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS agents(id TEXT PRIMARY KEY,name TEXT,category TEXT,description TEXT,status TEXT DEFAULT 'active',version INTEGER DEFAULT 1,created_at TEXT);
        CREATE TABLE IF NOT EXISTS skills(id TEXT PRIMARY KEY,name TEXT,description TEXT,body TEXT,permissions TEXT DEFAULT '[]',status TEXT DEFAULT 'active',pinned INTEGER DEFAULT 0,created_at TEXT);
        CREATE TABLE IF NOT EXISTS tools(id TEXT PRIMARY KEY,name TEXT,description TEXT,risk TEXT,tags TEXT DEFAULT '[]',enabled INTEGER DEFAULT 1);
        CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY,task TEXT,agent TEXT,status TEXT,created_at TEXT,router_json TEXT,context_json TEXT,token_count INTEGER DEFAULT 0,final_text TEXT);
        CREATE TABLE IF NOT EXISTS approvals(id TEXT PRIMARY KEY,run_id TEXT,tool TEXT,args_json TEXT,args_hash TEXT,reason TEXT,status TEXT DEFAULT 'pending',created_at TEXT);
        CREATE TABLE IF NOT EXISTS tasks(id TEXT PRIMARY KEY,title TEXT,status TEXT,owner TEXT,parent_id TEXT,created_at TEXT);
        CREATE TABLE IF NOT EXISTS memories(id TEXT PRIMARY KEY,scope TEXT,owner TEXT,text TEXT,tags TEXT,created_at TEXT);
        CREATE TABLE IF NOT EXISTS proposals(id TEXT PRIMARY KEY,kind TEXT,target TEXT,title TEXT,evidence TEXT,status TEXT DEFAULT 'pending',created_at TEXT);
        CREATE TABLE IF NOT EXISTS audit(id TEXT PRIMARY KEY,action TEXT,actor TEXT,details TEXT,created_at TEXT);
        CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT,updated_at TEXT);
        CREATE TABLE IF NOT EXISTS providers(id TEXT PRIMARY KEY,name TEXT,type TEXT,base_url TEXT,model TEXT,key_ref TEXT,enabled INTEGER DEFAULT 1,created_at TEXT,updated_at TEXT);
        CREATE TABLE IF NOT EXISTS run_events(id TEXT PRIMARY KEY,run_id TEXT,event TEXT,payload TEXT,created_at TEXT);
        CREATE TABLE IF NOT EXISTS subtasks(id TEXT PRIMARY KEY,run_id TEXT,title TEXT,owner_agent TEXT,status TEXT,depends_on TEXT DEFAULT '[]',created_at TEXT,updated_at TEXT);
        CREATE TABLE IF NOT EXISTS agent_messages(id TEXT PRIMARY KEY,run_id TEXT,from_agent TEXT,to_agent TEXT,content TEXT,kind TEXT DEFAULT 'message',created_at TEXT);
        CREATE TABLE IF NOT EXISTS blackboard_entries(id TEXT PRIMARY KEY,run_id TEXT,key TEXT,value TEXT,author_agent TEXT,confidence REAL DEFAULT 1,visibility TEXT DEFAULT 'run',version INTEGER DEFAULT 1,created_at TEXT,updated_at TEXT,UNIQUE(run_id,key));
        CREATE TABLE IF NOT EXISTS artifacts(id TEXT PRIMARY KEY,run_id TEXT,agent TEXT,path TEXT,kind TEXT,summary TEXT,created_at TEXT);
        CREATE TABLE IF NOT EXISTS routing_log(id TEXT PRIMARY KEY,run_id TEXT,task_hash TEXT,decision TEXT,created_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_runs_created ON runs(created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_runs_status ON runs(status);
        CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
        CREATE INDEX IF NOT EXISTS idx_approvals_status ON approvals(status);
        CREATE INDEX IF NOT EXISTS idx_run_events_run ON run_events(run_id,created_at);
        CREATE INDEX IF NOT EXISTS idx_subtasks_run ON subtasks(run_id,status);
        CREATE INDEX IF NOT EXISTS idx_messages_run ON agent_messages(run_id,created_at);
        CREATE INDEX IF NOT EXISTS idx_blackboard_run ON blackboard_entries(run_id,key);
        CREATE INDEX IF NOT EXISTS idx_providers_enabled ON providers(enabled);
      `);
    },
  },
  {
    version: 2,
    apply(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS runtime_checkpoints (
          run_id TEXT PRIMARY KEY,
          state_json TEXT NOT NULL,
          approval_id TEXT,
          args_hash TEXT,
          attempts INTEGER NOT NULL DEFAULT 0,
          updated_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_runtime_checkpoints_approval
          ON runtime_checkpoints(approval_id);

        CREATE TABLE IF NOT EXISTS connectors (
          id TEXT PRIMARY KEY,
          provider TEXT NOT NULL,
          account_id TEXT,
          display_name TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'disconnected',
          token_ref TEXT,
          scopes_json TEXT NOT NULL DEFAULT '[]',
          metadata_json TEXT NOT NULL DEFAULT '{}',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS connector_grants (
          id TEXT PRIMARY KEY,
          connector_id TEXT NOT NULL REFERENCES connectors(id) ON DELETE CASCADE,
          agent_id TEXT NOT NULL,
          scopes_json TEXT NOT NULL DEFAULT '[]',
          granted_by TEXT NOT NULL,
          created_at TEXT NOT NULL,
          revoked_at TEXT,
          UNIQUE(connector_id, agent_id)
        );

        CREATE TABLE IF NOT EXISTS library_items (
          id TEXT PRIMARY KEY,
          kind TEXT NOT NULL CHECK(kind IN ('agent','skill','tool')),
          name TEXT NOT NULL,
          definition_json TEXT NOT NULL,
          state TEXT NOT NULL DEFAULT 'active',
          version INTEGER NOT NULL DEFAULT 1,
          pinned INTEGER NOT NULL DEFAULT 0,
          source TEXT NOT NULL DEFAULT 'local',
          content_hash TEXT NOT NULL,
          deleted_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_library_items_state ON library_items(kind,state,pinned);
        CREATE TABLE IF NOT EXISTS library_history (
          id TEXT PRIMARY KEY,
          item_id TEXT NOT NULL REFERENCES library_items(id),
          version INTEGER NOT NULL,
          definition_json TEXT NOT NULL,
          content_hash TEXT NOT NULL,
          change_reason TEXT NOT NULL,
          actor TEXT NOT NULL,
          created_at TEXT NOT NULL,
          UNIQUE(item_id,version)
        );
        CREATE TABLE IF NOT EXISTS item_metrics (
          item_id TEXT NOT NULL,
          metric TEXT NOT NULL,
          value REAL NOT NULL,
          sample_count INTEGER NOT NULL DEFAULT 0,
          measured_at TEXT NOT NULL,
          PRIMARY KEY(item_id,metric,measured_at)
        );
        CREATE TABLE IF NOT EXISTS llm_calls (
          id TEXT PRIMARY KEY,
          run_id TEXT NOT NULL,
          agent_id TEXT NOT NULL,
          provider TEXT NOT NULL,
          model TEXT NOT NULL,
          request_json TEXT NOT NULL,
          response_json TEXT,
          input_tokens INTEGER NOT NULL DEFAULT 0,
          output_tokens INTEGER NOT NULL DEFAULT 0,
          latency_ms INTEGER,
          status TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_llm_calls_run ON llm_calls(run_id,created_at);
        CREATE TABLE IF NOT EXISTS updates (
          id TEXT PRIMARY KEY,
          component TEXT NOT NULL,
          channel TEXT NOT NULL,
          from_version TEXT,
          to_version TEXT NOT NULL,
          manifest_json TEXT NOT NULL,
          permission_diff_json TEXT NOT NULL DEFAULT '[]',
          state TEXT NOT NULL,
          previous_path TEXT,
          installed_path TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS settings_history (
          id TEXT PRIMARY KEY,
          setting_key TEXT NOT NULL,
          old_value_json TEXT,
          new_value_json TEXT,
          changed_by TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
      `);

      const proposalColumns = new Set(db.prepare('PRAGMA table_info(proposals)').all().map((column) => column.name));
      const additions = {
        diff: "TEXT NOT NULL DEFAULT ''",
        created_by: "TEXT NOT NULL DEFAULT 'system'",
        updated_at: 'TEXT',
        evidence_json: "TEXT NOT NULL DEFAULT '[]'",
      };
      for (const [name, declaration] of Object.entries(additions)) {
        if (!proposalColumns.has(name)) db.exec(`ALTER TABLE proposals ADD COLUMN ${name} ${declaration}`);
      }
    },
  },
  {
    version: 3,
    apply(db) {
      for(const [table,name,declaration] of [
        ['runs','session_id','TEXT'],
        ['approvals','decision_scope',"TEXT NOT NULL DEFAULT 'once'"],
      ]){
        const columns=new Set(db.prepare(`PRAGMA table_info(${table})`).all().map(column=>column.name));
        if(!columns.has(name))db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${declaration}`);
      }
    },
  },
  {
    version: 4,
    apply(db) {
      const hasTools=db.prepare("SELECT 1 AS present FROM sqlite_master WHERE type='table' AND name='tools'").get();
      if(hasTools)db.exec("UPDATE tools SET risk='write' WHERE id IN ('agent.message','blackboard.write')");
    },
  },
  {
    version: 5,
    apply(db) {
      const hasMessages=db.prepare("SELECT 1 AS present FROM sqlite_master WHERE type='table' AND name='agent_messages'").get();
      if(hasMessages){const columns=new Set(db.prepare('PRAGMA table_info(agent_messages)').all().map(column=>column.name));
        for(const [name,declaration] of [['correlation_id','TEXT'],['expires_at','TEXT']])if(!columns.has(name))db.exec(`ALTER TABLE agent_messages ADD COLUMN ${name} ${declaration}`);}
      db.exec(`CREATE TABLE IF NOT EXISTS agent_message_cursors(
        run_id TEXT NOT NULL,
        agent_id TEXT NOT NULL,
        last_rowid INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        PRIMARY KEY(run_id,agent_id)
      );
      `);
      if(hasMessages)db.exec('CREATE INDEX IF NOT EXISTS idx_agent_messages_delivery ON agent_messages(run_id,to_agent,created_at); CREATE INDEX IF NOT EXISTS idx_agent_messages_correlation ON agent_messages(run_id,correlation_id);');
    },
  },
  {
    version: 6,
    apply(db) {
      const hasProviders=db.prepare("SELECT 1 AS present FROM sqlite_master WHERE type='table' AND name='providers'").get();
      if(!hasProviders)return;
      const columns=new Set(db.prepare('PRAGMA table_info(providers)').all().map(column=>column.name));
      for(const [name,declaration] of [
        ['timeout_ms','INTEGER NOT NULL DEFAULT 30000'],['temperature','REAL NOT NULL DEFAULT 0.2'],['max_tokens','INTEGER NOT NULL DEFAULT 1200'],
        ['key_suffix','TEXT'],['last_tested_at','TEXT'],['last_latency_ms','INTEGER'],['last_error','TEXT'],
        ['input_tokens','INTEGER NOT NULL DEFAULT 0'],['output_tokens','INTEGER NOT NULL DEFAULT 0'],
      ])if(!columns.has(name))db.exec(`ALTER TABLE providers ADD COLUMN ${name} ${declaration}`);
    },
  },
  {
    version: 7,
    apply(db) {
      db.exec(`CREATE TABLE IF NOT EXISTS blackboard_acl(
        run_id TEXT NOT NULL,
        key TEXT NOT NULL,
        agent_id TEXT NOT NULL,
        can_read INTEGER NOT NULL DEFAULT 0,
        can_write INTEGER NOT NULL DEFAULT 0,
        updated_by TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY(run_id,key,agent_id)
      );
      CREATE TABLE IF NOT EXISTS blackboard_history(
        id TEXT PRIMARY KEY,
        run_id TEXT NOT NULL,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        author_agent TEXT NOT NULL,
        source TEXT NOT NULL,
        confidence REAL NOT NULL,
        version INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_blackboard_history_run_key ON blackboard_history(run_id,key,version);
      CREATE INDEX IF NOT EXISTS idx_blackboard_acl_agent ON blackboard_acl(run_id,agent_id);`);
    },
  },
  {
    version: 8,
    apply(db) {
      const agents=db.prepare("SELECT 1 AS present FROM sqlite_master WHERE type='table' AND name='agents'").get();
      if(agents){const columns=new Set(db.prepare('PRAGMA table_info(agents)').all().map(column=>column.name));if(!columns.has('provider_id'))db.exec('ALTER TABLE agents ADD COLUMN provider_id TEXT');}
      db.exec(`CREATE TABLE IF NOT EXISTS workflows(
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        definition_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_workflows_updated ON workflows(updated_at DESC);`);
    },
  },
  {
    version: 9,
    apply(db) {
      const hasTools=db.prepare("SELECT 1 AS present FROM sqlite_master WHERE type='table' AND name='tools'").get();
      if(hasTools){const toolColumns=new Set(db.prepare('PRAGMA table_info(tools)').all().map(column=>column.name));
        for(const [name,declaration] of [['source',"TEXT NOT NULL DEFAULT 'builtin'"],['server_id','TEXT']])if(!toolColumns.has(name))db.exec(`ALTER TABLE tools ADD COLUMN ${name} ${declaration}`);}
      db.exec(`CREATE TABLE IF NOT EXISTS mcp_servers(
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        command TEXT NOT NULL,
        args_json TEXT NOT NULL DEFAULT '[]',
        cwd TEXT,
        env_names_json TEXT NOT NULL DEFAULT '[]',
        tier TEXT NOT NULL DEFAULT 'write',
        trusted INTEGER NOT NULL DEFAULT 0,
        enabled INTEGER NOT NULL DEFAULT 0,
        allowed_agents_json TEXT NOT NULL DEFAULT '[]',
        status TEXT NOT NULL DEFAULT 'disabled',
        last_error TEXT,
        last_latency_ms INTEGER,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_mcp_servers_enabled ON mcp_servers(enabled,trusted);
      `);
    },
  },
  {
    version: 10,
    apply(db) {
      const columns=new Set(db.prepare('PRAGMA table_info(mcp_servers)').all().map(column=>column.name));
      for(const [name,declaration] of [['transport_type',"TEXT NOT NULL DEFAULT 'stdio'"],['url','TEXT'],['auth_env_name','TEXT']])if(!columns.has(name))db.exec(`ALTER TABLE mcp_servers ADD COLUMN ${name} ${declaration}`);
    },
  },
  {
    version: 11,
    apply(db) {
      const additions = {
        system_prompt: "TEXT NOT NULL DEFAULT ''", responsibilities: "TEXT NOT NULL DEFAULT '[]'",
        allowed_tools: "TEXT NOT NULL DEFAULT '[]'", allowed_skills: "TEXT NOT NULL DEFAULT '[]'",
        permission_tier: "TEXT NOT NULL DEFAULT 'read'", max_steps: 'INTEGER NOT NULL DEFAULT 8',
        max_tokens: 'INTEGER NOT NULL DEFAULT 12000', model_preference: 'TEXT', provider_id: 'TEXT',
        input_schema: "TEXT NOT NULL DEFAULT '{}'", output_schema: "TEXT NOT NULL DEFAULT '{}'",
        examples: "TEXT NOT NULL DEFAULT '[]'", dependencies: "TEXT NOT NULL DEFAULT '[]'", updated_at: 'TEXT',
      };
      const agentColumns = new Set(db.prepare('PRAGMA table_info(agents)').all().map((column) => column.name));
      for (const [name, declaration] of Object.entries(additions)) {
        if (!agentColumns.has(name)) db.exec(`ALTER TABLE agents ADD COLUMN ${name} ${declaration}`);
      }
      const runColumns = new Set(db.prepare('PRAGMA table_info(runs)').all().map((column) => column.name));
      if (!runColumns.has('parent_run_id')) db.exec('ALTER TABLE runs ADD COLUMN parent_run_id TEXT');
    },
  },
  {
    version: 12,
    apply(db) {
      const columns=new Set(db.prepare('PRAGMA table_info(providers)').all().map(column=>column.name));
      for(const [name,declaration] of [['context_limit','INTEGER'],['max_output','INTEGER'],['concurrency','INTEGER NOT NULL DEFAULT 1'],['capabilities_json',"TEXT NOT NULL DEFAULT '{}'"]])if(!columns.has(name))db.exec(`ALTER TABLE providers ADD COLUMN ${name} ${declaration}`);
      db.exec(`CREATE TABLE IF NOT EXISTS model_catalog(
        provider_id TEXT NOT NULL REFERENCES providers(id) ON DELETE CASCADE, model_id TEXT NOT NULL,
        display_name TEXT NOT NULL, metadata_json TEXT NOT NULL DEFAULT '{}', availability TEXT NOT NULL DEFAULT 'unknown',
        enabled INTEGER NOT NULL DEFAULT 1, last_discovered_at TEXT, last_verified_at TEXT, capability_test_results TEXT NOT NULL DEFAULT '{}',
        PRIMARY KEY(provider_id,model_id)
      );
      CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT,updated_at TEXT);
      CREATE INDEX IF NOT EXISTS idx_model_catalog_available ON model_catalog(provider_id,enabled,availability);
      INSERT OR IGNORE INTO settings(key,value,updated_at) VALUES('local_only','false',datetime('now'));`);
    },
  },
  {
    version: 13,
    apply(db) {
      for(const [table,additions] of [
        ['tools',[['input_schema_json',"TEXT NOT NULL DEFAULT '{}'"],['output_schema_json',"TEXT NOT NULL DEFAULT '{}'"],['permissions_json',"TEXT NOT NULL DEFAULT '[]'"],['discovered_at','TEXT'],['last_verified_at','TEXT'],['availability',"TEXT NOT NULL DEFAULT 'catalog-only'"]]],
        ['connectors',[['connector_type',"TEXT NOT NULL DEFAULT 'mcp'"],['version','TEXT'],['auth_type',"TEXT NOT NULL DEFAULT 'none'"],['capabilities_json',"TEXT NOT NULL DEFAULT '[]'"],['configuration_schema_json',"TEXT NOT NULL DEFAULT '{}'"],['required_scopes_json',"TEXT NOT NULL DEFAULT '[]'"],['last_latency_ms','INTEGER'],['last_error','TEXT']]],
        ['connector_grants',[['tool_id','TEXT'],['workspace','TEXT'],['session_id','TEXT'],['action',"TEXT NOT NULL DEFAULT 'allow'"],['risk',"TEXT NOT NULL DEFAULT 'read'"]]],
      ]){const columns=new Set(db.prepare(`PRAGMA table_info(${table})`).all().map(c=>c.name));for(const [name,declaration] of additions)if(!columns.has(name))db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${declaration}`);}
      db.exec(`CREATE TABLE IF NOT EXISTS mcp_tool_grants(
        id TEXT PRIMARY KEY,server_id TEXT NOT NULL REFERENCES mcp_servers(id) ON DELETE CASCADE,
        tool_name TEXT NOT NULL,agent_id TEXT NOT NULL,workspace TEXT,session_id TEXT,
        action TEXT NOT NULL CHECK(action IN ('allow','deny')),risk TEXT NOT NULL CHECK(risk IN ('read','write','exec','screen','network','send')),
        granted_by TEXT NOT NULL DEFAULT 'local-user',created_at TEXT NOT NULL,revoked_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_mcp_tool_grants_lookup ON mcp_tool_grants(server_id,tool_name,agent_id,revoked_at);`);
    },
  },
  {
    version: 14,
    apply(db) {
      const columns=new Set(db.prepare('PRAGMA table_info(agents)').all().map(column=>column.name));
      const additions=[['role',"TEXT NOT NULL DEFAULT 'generalist'"],['capabilities_json',"TEXT NOT NULL DEFAULT '[]'"],['allowed_mcp_servers_json',"TEXT NOT NULL DEFAULT '[]'"],['allowed_models_json',"TEXT NOT NULL DEFAULT '[]'"],['context_limit','INTEGER NOT NULL DEFAULT 32000'],['token_budget','INTEGER NOT NULL DEFAULT 12000'],['cost_budget_usd','REAL NOT NULL DEFAULT 0'],['step_limit','INTEGER NOT NULL DEFAULT 8'],['timeout_ms','INTEGER NOT NULL DEFAULT 300000'],['retry_policy_json',"TEXT NOT NULL DEFAULT '{\"max_attempts\":1,\"base_delay_ms\":100}'"],['delegation_policy_json',"TEXT NOT NULL DEFAULT '{\"enabled\":false,\"max_depth\":0,\"max_children\":0,\"allowed_agents\":[]}'"]];
      for(const [name,declaration] of additions)if(!columns.has(name))db.exec(`ALTER TABLE agents ADD COLUMN ${name} ${declaration}`);
      db.exec(`CREATE TABLE IF NOT EXISTS agent_message_deliveries(
        run_id TEXT NOT NULL,agent_id TEXT NOT NULL,message_id TEXT NOT NULL REFERENCES agent_messages(id) ON DELETE CASCADE,
        delivered_at TEXT NOT NULL,acked_at TEXT,PRIMARY KEY(run_id,agent_id,message_id)
      );
      CREATE INDEX IF NOT EXISTS idx_message_delivery_pending ON agent_message_deliveries(run_id,agent_id,acked_at,delivered_at);
      CREATE TABLE IF NOT EXISTS delegation_requests(
        id TEXT PRIMARY KEY,root_run_id TEXT NOT NULL,parent_run_id TEXT NOT NULL,child_run_id TEXT,
        requesting_agent TEXT NOT NULL,target_agent TEXT NOT NULL,task_hash TEXT NOT NULL,capabilities_json TEXT NOT NULL DEFAULT '[]',
        depth INTEGER NOT NULL,status TEXT NOT NULL,created_at TEXT NOT NULL,finished_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_delegations_root ON delegation_requests(root_run_id,created_at);`);
      const existing=db.prepare('SELECT id FROM agents').all();
      for(const agent of existing)db.prepare("UPDATE agents SET token_budget=CASE WHEN token_budget=12000 THEN max_tokens ELSE token_budget END,step_limit=CASE WHEN step_limit=8 THEN max_steps ELSE step_limit END WHERE id=?").run(agent.id);
    },
  },
  {
    version: 15,
    apply(db) {
      const columns=new Set(db.prepare('PRAGMA table_info(runs)').all().map(column=>column.name));
      for(const [name,declaration] of [['structured_result_json','TEXT'],['cost_usd','REAL'],['duration_ms','INTEGER']])if(!columns.has(name))db.exec(`ALTER TABLE runs ADD COLUMN ${name} ${declaration}`);
      const hasSubtasks=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='subtasks'").get();
      if(hasSubtasks){const subtaskColumns=new Set(db.prepare('PRAGMA table_info(subtasks)').all().map(column=>column.name));if(!subtaskColumns.has('attempt'))db.exec('ALTER TABLE subtasks ADD COLUMN attempt INTEGER NOT NULL DEFAULT 1');}
      db.exec('CREATE INDEX IF NOT EXISTS idx_runs_parent_status ON runs(parent_run_id,status,created_at);');
    },
  },
  {
    version: 16,
    apply(db) {
      const columns=new Set(db.prepare('PRAGMA table_info(agents)').all().map(column=>column.name));
      if(!columns.has('evaluation_tasks_json'))db.exec("ALTER TABLE agents ADD COLUMN evaluation_tasks_json TEXT NOT NULL DEFAULT '[]'");
    },
  },
  {
    version: 17,
    apply(db) {
      const addColumns=(table,additions)=>{const columns=new Set(db.prepare(`PRAGMA table_info(${table})`).all().map(column=>column.name));for(const [name,declaration] of additions)if(!columns.has(name))db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${declaration}`);};
      const tableExists=table=>Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table));
      if(tableExists('skills'))addColumns('skills',[
        ['metadata_json',"TEXT NOT NULL DEFAULT '{}'"],['skill_version','TEXT NOT NULL DEFAULT \'1.0.0\''],['source',"TEXT NOT NULL DEFAULT 'bundled'"],['trusted','INTEGER NOT NULL DEFAULT 1'],['active_version','INTEGER NOT NULL DEFAULT 1'],['updated_at','TEXT'],['archived_at','TEXT'],
      ]);
      if(tableExists('memories'))addColumns('memories',[
        ['type',"TEXT NOT NULL DEFAULT 'fact'"],['source',"TEXT NOT NULL DEFAULT 'user'"],['provenance_json',"TEXT NOT NULL DEFAULT '{}'"],['updated_at','TEXT'],['expires_at','TEXT'],['confidence','REAL NOT NULL DEFAULT 0.8'],['sensitivity',"TEXT NOT NULL DEFAULT 'normal'"],['permissions_json',"TEXT NOT NULL DEFAULT '[]'"],['workspace','TEXT'],['session_id','TEXT'],['run_id','TEXT'],['embedding_model_id','TEXT'],
      ]);
      if(tableExists('memories'))db.exec(`CREATE INDEX IF NOT EXISTS idx_memories_scope_owner_updated ON memories(scope,owner,updated_at DESC);
        CREATE INDEX IF NOT EXISTS idx_memories_expiry ON memories(expires_at);`);
      db.exec(`
        CREATE TABLE IF NOT EXISTS embedding_models(
          id TEXT PRIMARY KEY,provider TEXT NOT NULL,model TEXT NOT NULL,dimensions INTEGER NOT NULL,version INTEGER NOT NULL DEFAULT 1,
          endpoint TEXT,local_path TEXT,enabled INTEGER NOT NULL DEFAULT 1,is_default INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,updated_at TEXT NOT NULL,UNIQUE(provider,model,version)
        );
        CREATE TABLE IF NOT EXISTS memory_embeddings(
          memory_id TEXT NOT NULL REFERENCES memories(id) ON DELETE CASCADE,model_id TEXT NOT NULL REFERENCES embedding_models(id),
          dimensions INTEGER NOT NULL,vector_json TEXT NOT NULL,content_hash TEXT NOT NULL,created_at TEXT NOT NULL,
          PRIMARY KEY(memory_id,model_id)
        );
        CREATE TABLE IF NOT EXISTS routing_evaluations(
          id TEXT PRIMARY KEY,name TEXT NOT NULL,dataset_hash TEXT NOT NULL,results_json TEXT NOT NULL,created_at TEXT NOT NULL
        );`);
    },
  },
  {
    version: 18,
    apply(db) {
      const tableExists=table=>Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table));
      if(tableExists('workflows')){const columns=new Set(db.prepare('PRAGMA table_info(workflows)').all().map(column=>column.name));for(const [name,declaration] of [['version','INTEGER NOT NULL DEFAULT 1'],['status',"TEXT NOT NULL DEFAULT 'active'"]])if(!columns.has(name))db.exec(`ALTER TABLE workflows ADD COLUMN ${name} ${declaration}`);}
      if(tableExists('subtasks')){const columns=new Set(db.prepare('PRAGMA table_info(subtasks)').all().map(column=>column.name));for(const [name,declaration] of [['node_key','TEXT'],['input_json',"TEXT NOT NULL DEFAULT '{}'"],['output_json',"TEXT NOT NULL DEFAULT '{}'"],['state_history_json',"TEXT NOT NULL DEFAULT '[]'"],['verification_json',"TEXT NOT NULL DEFAULT '{}'"],['required_capabilities_json',"TEXT NOT NULL DEFAULT '[]'"],['required_tools_json',"TEXT NOT NULL DEFAULT '[]'"],['policy_json',"TEXT NOT NULL DEFAULT '{}'"],['retry_policy_json',"TEXT NOT NULL DEFAULT '{}'"],['timeout_ms','INTEGER'],['budget_json',"TEXT NOT NULL DEFAULT '{}'"],['idempotency_key','TEXT'],['started_at','TEXT'],['finished_at','TEXT'],['duration_ms','INTEGER']])if(!columns.has(name))db.exec(`ALTER TABLE subtasks ADD COLUMN ${name} ${declaration}`);}
      if(tableExists('artifacts')){const columns=new Set(db.prepare('PRAGMA table_info(artifacts)').all().map(column=>column.name));for(const [name,declaration] of [['filename','TEXT'],['mime_type',"TEXT NOT NULL DEFAULT 'application/octet-stream'"],['source_task_id','TEXT'],['storage_location','TEXT'],['provenance_json',"TEXT NOT NULL DEFAULT '{}'"],['version','INTEGER NOT NULL DEFAULT 1'],['checksum_sha256','TEXT'],['size_bytes','INTEGER']])if(!columns.has(name))db.exec(`ALTER TABLE artifacts ADD COLUMN ${name} ${declaration}`);}
      db.exec(`CREATE TABLE IF NOT EXISTS workflow_controls(run_id TEXT PRIMARY KEY REFERENCES runs(id) ON DELETE CASCADE,desired_state TEXT NOT NULL,updated_at TEXT NOT NULL,reason TEXT);
        CREATE TABLE IF NOT EXISTS workflow_approvals(id TEXT PRIMARY KEY,run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,task_id TEXT,action TEXT NOT NULL,args_hash TEXT NOT NULL,context_hash TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL,decided_at TEXT,decided_by TEXT);
        CREATE INDEX IF NOT EXISTS idx_workflow_approvals_run_status ON workflow_approvals(run_id,status);
        CREATE TABLE IF NOT EXISTS artifact_versions(artifact_id TEXT NOT NULL REFERENCES artifacts(id) ON DELETE CASCADE,version INTEGER NOT NULL,checksum_sha256 TEXT NOT NULL,storage_location TEXT NOT NULL,created_at TEXT NOT NULL,PRIMARY KEY(artifact_id,version));`);
      if(tableExists('subtasks'))db.exec('CREATE INDEX IF NOT EXISTS idx_subtasks_state_run ON subtasks(run_id,status,created_at)');
    },
  },
  {
    version: 19,
    apply(db) {
      db.exec(`CREATE TABLE IF NOT EXISTS research_sources(
        id TEXT PRIMARY KEY,run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,agent_id TEXT NOT NULL,
        url TEXT NOT NULL,title TEXT NOT NULL DEFAULT '',domain TEXT NOT NULL,retrieved_at TEXT NOT NULL,published_at TEXT,
        extracted_text TEXT NOT NULL,source_type TEXT NOT NULL,trust_classification TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',content_hash TEXT NOT NULL,metadata_json TEXT NOT NULL DEFAULT '{}',
        UNIQUE(run_id,url));
        CREATE INDEX IF NOT EXISTS idx_research_sources_run_time ON research_sources(run_id,retrieved_at);`);
    },
  },
  {
    version: 20,
    apply(db) {
      db.exec('CREATE TABLE IF NOT EXISTS audit(id TEXT PRIMARY KEY,action TEXT,actor TEXT,details TEXT,created_at TEXT);');
      db.exec(`CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON audit BEGIN SELECT RAISE(ABORT,'security audit records are append-only'); END;
        CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON audit BEGIN SELECT RAISE(ABORT,'security audit records are append-only'); END;
        CREATE INDEX IF NOT EXISTS idx_audit_created ON audit(created_at DESC);`);
    },
  },
  {
    version: 21,
    apply(db) {
      db.exec(`CREATE TABLE IF NOT EXISTS agent_evaluations(
        id TEXT PRIMARY KEY,agent_id TEXT NOT NULL REFERENCES agents(id),run_id TEXT NOT NULL REFERENCES runs(id),
        passed INTEGER NOT NULL,metrics_json TEXT NOT NULL,created_at TEXT NOT NULL,
        UNIQUE(agent_id,run_id));
        CREATE INDEX IF NOT EXISTS idx_agent_evaluations_agent_time ON agent_evaluations(agent_id,created_at DESC);
        ALTER TABLE proposals ADD COLUMN risks_json TEXT NOT NULL DEFAULT '[]';
        ALTER TABLE proposals ADD COLUMN tests_json TEXT NOT NULL DEFAULT '[]';`);
    },
  },
];

export function runMigrations(db, now = () => new Date().toISOString()) {
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations(version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)');
  // Early builds created version-1 tables inline. Record that baseline before
  // applying later versions so upgrades never try to recreate or rewrite data.
  const hasLegacyBaseline = db.prepare("SELECT 1 AS present FROM sqlite_master WHERE type='table' AND name='agents'").get();
  if (hasLegacyBaseline) db.prepare('INSERT OR IGNORE INTO schema_migrations(version, applied_at) VALUES(1, ?)').run(now());
  for (const migration of migrations) {
    const exists = db.prepare('SELECT 1 AS present FROM schema_migrations WHERE version=?').get(migration.version);
    if (exists) continue;
    db.exec('BEGIN IMMEDIATE');
    try {
      migration.apply(db);
      db.prepare('INSERT INTO schema_migrations(version, applied_at) VALUES(?, ?)').run(migration.version, now());
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
}
