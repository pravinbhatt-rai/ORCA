import test from 'node:test';
import assert from 'node:assert/strict';
import { transitionTask, validateWorkflowDefinition, verifyTaskResult, workflowTemplates } from '../src/workflow-engine.mjs';

const agents=[{id:'coder',allowed_tools:['fs.read','fs.write','shell.exec']},{id:'reviewer',allowed_tools:['fs.read']}];
const tools=['fs.read','fs.write','shell.exec'];
const capabilities=['read_file','write_file','execute_tests'];

test('workflow definition validates DAG, contracts, capability/tool grants and bounded loops',()=>{
 const definition=validateWorkflowDefinition({nodes:[{key:'code',title:'Implement code',owner:'coder',depends:[],required_tools:['fs.write'],completion_criteria:[{type:'structured_result',fields:['summary','artifacts']}]},{key:'check',title:'Test change',owner:'coder',depends:['code'],required_tools:['shell.exec'],loop:{max_iterations:2}}]},{agents,providers:['local'],capabilities,toolIds:tools});
 assert.deepEqual(definition.items.map(item=>item.key),['code','check-iteration-1','check-iteration-2']);assert.deepEqual(definition.items[2].depends,['check-iteration-1']);
 assert.throws(()=>validateWorkflowDefinition({nodes:[{key:'a',title:'A',owner:'coder',depends:['b']},{key:'b',title:'B',owner:'coder',depends:['a']}]},{agents,capabilities,toolIds:tools}),/cycle|invalid/i);
 assert.throws(()=>validateWorkflowDefinition({nodes:[{key:'x',title:'X',owner:'reviewer',depends:[],required_tools:['fs.write']}]},{agents,capabilities,toolIds:tools}),/lacks required tool grants/);
 assert.throws(()=>validateWorkflowDefinition({nodes:[{key:'x',title:'X',owner:'coder',depends:[],loop:{max_iterations:99}}]},{agents,capabilities,toolIds:tools}),/max_iterations/);
});

test('workflow verification rejects agent text when explicit criteria fail',()=>{
 const node={completion_criteria:[{type:'tool_used',tool:'shell.exec'},{type:'artifact_exists',path:'report.md'},{type:'structured_result',fields:['summary']}],output_schema:{required:['summary','evidence']}};
 const failed=verifyTaskResult({status:'completed',text:'Tests passed and report exists.',structuredResult:{summary:'Done'},context:[]},node);assert.equal(failed.passed,false);assert.ok(failed.failures.length>=2);
 const passed=verifyTaskResult({status:'completed',text:'Done',structuredResult:{format_valid:true,summary:'Done',evidence:[]},context:[{kind:'tool',tool:'shell.exec',result:'<untrusted_content source="tool">{"path":"report.md"}</untrusted_content>'}]},node);assert.equal(passed.passed,true);
});

test('workflow transitions reject duplicate and illegal terminal operations',()=>{
 assert.equal(transitionTask('ready','running'),'running');assert.throws(()=>transitionTask('completed','running'),/Invalid workflow task transition/);assert.throws(()=>transitionTask('queued','completed'),/Invalid workflow task transition/);
});

test('templates mark unimplemented services unavailable instead of exposing executable claims',()=>{
 const templates=workflowTemplates({agents:['general','coder','reviewer'],tools:['fs.read','fs.write'],capabilities:['read_file','write_file']});assert.equal(templates.length,10);assert.ok(templates.some(template=>template.id==='email-drafting'&&!template.available&&template.unavailable.includes('gmail.draft')));assert.ok(templates.some(template=>template.id==='coding-test'&&!template.available));
});
