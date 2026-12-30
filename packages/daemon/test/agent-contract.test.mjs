import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN_AGENT_PROFILES, parseAgentProfile, validateAgentProfile } from '../src/agent-contract.mjs';

test('built-in specialist profiles are distinct and satisfy the agent contract',()=>{
 const profiles=[...BUILTIN_AGENT_PROFILES,{id:'coder',name:'Coder',role:'coding_engineer',description:'Implements software.',system_prompt:'Inspect and implement.',responsibilities:['implement'],evaluation_tasks:['Implement one tested change.'],capabilities:['Node.js'],allowed_tools:['fs.read'],allowed_mcp_servers:[],allowed_skills:[],allowed_models:[],input_schema:{type:'object',properties:{}},output_schema:{type:'object',properties:{}},permission_tier:'write',context_limit:32000,token_budget:12000,cost_budget_usd:0,step_limit:8,timeout_ms:300000,retry_policy:{max_attempts:2,base_delay_ms:100},delegation_policy:{enabled:false,max_depth:0,max_children:0,allowed_agents:[]}}];
 assert.equal(new Set(profiles.map(profile=>profile.id)).size,profiles.length);
 for(const profile of profiles)assert.equal(validateAgentProfile(profile).id,profile.id);
 assert.ok(profiles.some(profile=>profile.role==='security_analyst'));
 assert.ok(profiles.some(profile=>profile.role==='database_engineer'));
});

test('agent contracts reject unsafe limits and parse persisted JSON fields',()=>{
 const valid={...BUILTIN_AGENT_PROFILES[0],input_schema:{type:'object',properties:{}},output_schema:{type:'object',properties:{}},context_limit:32000,token_budget:12000,cost_budget_usd:0,step_limit:8,timeout_ms:300000,retry_policy:{max_attempts:2,base_delay_ms:100},delegation_policy:{enabled:true,max_depth:2,max_children:4,allowed_agents:[]}};
 assert.throws(()=>validateAgentProfile({...valid,step_limit:1000}),/step_limit/);
 assert.throws(()=>validateAgentProfile({...valid,retry_policy:{max_attempts:99,base_delay_ms:-1}}),/retry policy/);
 const parsed=parseAgentProfile({id:'x',responsibilities:'["research"]',capabilities_json:'["web"]',allowed_tools:'["fs.read"]',input_schema:'{"type":"object","properties":{}}',retry_policy_json:'{"max_attempts":2,"base_delay_ms":10}',delegation_policy_json:'{"enabled":false,"max_depth":0,"max_children":0,"allowed_agents":[]}',max_tokens:2000,max_steps:3});
 assert.deepEqual(parsed.capabilities,['web']);assert.deepEqual(parsed.allowed_tools,['fs.read']);assert.equal(parsed.token_budget,2000);assert.equal(parsed.step_limit,3);
});
