import test from 'node:test';
import assert from 'node:assert/strict';
import { assembleContext, bm25, buildCapabilityRegistry, evaluateRouting, memoryAccessible, routeIntelligently, searchMemories, understandTask, validateEmbeddingConfig, validateSkill } from '../src/intelligence.mjs';

test('task understanding recognizes tool needs, privacy, risk, and collaboration deterministically',()=>{
 const result=understandTask('Search the web for current security guidance, compare sources, then write a report in the repo. Keep the request local and run tests.');
 assert.equal(result.category,'web_research');assert.ok(result.required_capabilities.includes('search_web'));assert.ok(result.required_capabilities.includes('write_file'));assert.equal(result.privacy,'restricted');assert.equal(result.human_approval_required,true);assert.equal(result.delegation_appropriate,true);
});

test('BM25 ranking is deterministic and capability discovery excludes unavailable implementations',()=>{
 const ranked=bm25('security code review',[{id:'coder',description:'implements software'},{id:'reviewer',description:'security code review'}]);assert.equal(ranked[0].id,'reviewer');
 const caps=buildCapabilityRegistry([{id:'fs.read',description:'Read file',tier:'read',executable:true},{id:'web.search',description:'Search web',tier:'network',executable:false}]);assert.equal(caps.find(cap=>cap.id==='read_file').availability,'available');assert.equal(caps.find(cap=>cap.id==='search_web').availability,'unavailable');
});

test('hybrid routing filters missing capabilities and agent grants while reporting honest route details',()=>{
 const caps=buildCapabilityRegistry([{id:'fs.read',description:'Read file',tier:'read',executable:true},{id:'shell.exec',description:'Run tests',tier:'exec',executable:true}]);
 const agents=[{id:'coder',name:'Coder',category:'software_engineering',description:'implements code',capabilities:['software engineering'],allowed_tools:['fs.read','shell.exec'],allowed_skills:['testing']},{id:'general',name:'General',category:'general_assistance',description:'general help',capabilities:[],allowed_tools:['fs.read'],allowed_skills:[]}];
 const route=routeIntelligently('Run the tests for this code change',{agents,capabilities:caps,skills:[{id:'testing',name:'Testing',description:'run tests',status:'active',required_capabilities:[]}],tools:[{id:'fs.read',executable:true},{id:'shell.exec',executable:true}],models:[{id:'verified-local',supports_tools:true}]});
 assert.equal(route.agent,'coder');assert.ok(route.selected_skills.some(skill=>skill.id==='testing'));assert.equal(route.model_requirements.tool_calling,true);
 const missing=routeIntelligently('Search the web for current information',{agents,capabilities:caps,skills:[],tools:[],models:[]});assert.ok(missing.unavailable_capabilities.includes('search_web'));assert.equal(missing.selected_agents.length,0);
});

test('skill validation rejects unreviewed active imports and unavailable requirements',()=>{
 const base={id:'safe-skill',name:'Safe skill',description:'Work safely.',version:'1.0.0',category:'general',instructions:'Do the task.',trusted:false,status:'active'};
 assert.throws(()=>validateSkill(base),/Unreviewed imported/);assert.throws(()=>validateSkill({...base,trusted:true,required_tools:['missing']} ,{tools:[]}),/unavailable tool/);
});

test('memory ACL, expiry, BM25 search, embedding version validation, and context budget hold',()=>{
 const scope={userId:'u1',workspace:'/repo',sessionId:'s1',agentId:'researcher',runId:'r1'},memories=[{id:'m1',scope:'user',owner:'u1',text:'Security review findings',confidence:.9},{id:'m2',scope:'user',owner:'u2',text:'Security review secret'},{id:'m3',scope:'user',owner:'u1',text:'expired security finding',expires_at:'2000-01-01T00:00:00.000Z'}];
 assert.equal(memoryAccessible(memories[0],scope),true);assert.equal(memoryAccessible(memories[1],scope),false);assert.deepEqual(searchMemories('security review',memories,scope).map(memory=>memory.id),['m1']);
 assert.throws(()=>validateEmbeddingConfig({provider:'ollama',model:'embed',dimensions:0,version:1}),/dimensions/);assert.equal(validateEmbeddingConfig({provider:'ollama',model:'embed',dimensions:768,version:1}).dimensions,768);
 const context=assembleContext({task:'a'.repeat(120),agent:{system_prompt:'b'.repeat(80)},memories:[{id:'m1',text:'c'.repeat(80)}],maxTokens:45});assert.ok(context.estimated_tokens<=45);assert.ok(context.items.every(item=>item.trust));
});

test('router evaluation returns reproducible classification and retrieval measures',()=>{
 const data=[{id:'code',task:'Review this code for security',category:'code_review',agent:'reviewer'},{id:'web',task:'Search the web for recent guidance',category:'web_research',unavailable:'search_web'}];
 const agents=[{id:'reviewer',name:'Reviewer',category:'code_review',description:'reviews code',capabilities:[],allowed_tools:[],allowed_skills:[]},{id:'general',name:'General',category:'general_assistance',description:'general',capabilities:[],allowed_tools:[],allowed_skills:[]}];
 const run=()=>evaluateRouting(data,task=>routeIntelligently(task,{agents,capabilities:[],skills:[],tools:[],models:[]}));const a=run(),b=run();assert.deepEqual(a.rows.map(row=>[row.category_correct,row.agent_correct,row.unavailable_detected]),b.rows.map(row=>[row.category_correct,row.agent_correct,row.unavailable_detected]));assert.equal(a.count,2);assert.ok(a.classification_accuracy>=.5);
});
