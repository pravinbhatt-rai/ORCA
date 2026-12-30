import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

test('dashboard pages render live records and management actions persist',async t=>{
  const dataDir=await mkdtemp(join(tmpdir(),'orca-dashboard-operations-')),port=34000+Math.floor(Math.random()*10000),base=`http://127.0.0.1:${port}`;
  const daemon=spawn(process.execPath,['packages/daemon/src/server.mjs'],{env:{...process.env,ORCHESTRA_HOME:dataDir,ORCHESTRA_PORT:String(port),ORCHESTRA_TEST_AUTH_BYPASS:'1'},stdio:['ignore','pipe','pipe']});let logs='';daemon.stdout.on('data',x=>logs+=x);daemon.stderr.on('data',x=>logs+=x);
  let browser;
  t.after(async()=>{if(browser)await browser.close();daemon.kill('SIGTERM');await Promise.race([new Promise(resolve=>daemon.once('exit',resolve)),new Promise(resolve=>setTimeout(resolve,3000))]);await rm(dataDir,{recursive:true,force:true});});
  let ready=false;for(let i=0;i<120;i++){try{if((await fetch(base+'/api/status')).ok){ready=true;break;}}catch{}await new Promise(resolve=>setTimeout(resolve,25));}assert.ok(ready,logs);
  browser=await chromium.launch({headless:true});const page=await browser.newPage();page.setDefaultTimeout(7000);await page.goto(base);await page.locator('#app').waitFor({state:'visible'});
  for(const name of ['canvas','overview','runs','agents','skills','tools','connectors','memory','tasks','approvals','router','lifecycle','updates','audit','settings']){await page.locator(`[data-page="${name}"]`).click();await page.locator('#crumb-title').waitFor();assert.equal(await page.locator('#crumb-title').textContent(),({canvas:'Canvas',overview:'Overview',runs:'Runs',agents:'Agents',skills:'Skills',tools:'Tools & MCP',connectors:'Connectors',memory:'Memory',tasks:'Task board',approvals:'Approvals',router:'Router analytics',lifecycle:'Lifecycle inbox',updates:'Updates',audit:'Audit log',settings:'Settings'})[name]);await page.locator('#content').waitFor();}
  await page.locator('[data-page="agents"]').click();await page.locator('[data-action="create-agent"]').click();const profile=JSON.parse(await page.locator('#agent-profile-json').inputValue());profile.id='dashboard_test_agent';profile.name='Dashboard test agent';profile.role='dashboard_test';profile.description='Profile created by dashboard integration test.';await page.locator('#agent-profile-json').fill(JSON.stringify(profile,null,2));await page.locator('#save-agent-profile').click();await page.getByText('Dashboard test agent',{exact:false}).waitFor();
  await page.locator('[data-page="skills"]').click();await page.locator('[data-action="create-skill"]').click();const skill=JSON.parse(await page.locator('#skill-profile-json').inputValue());skill.id='dashboard_test_skill';skill.name='Dashboard test skill';skill.description='Created by dashboard integration test.';await page.locator('#skill-profile-json').fill(JSON.stringify(skill,null,2));await page.locator('#save-skill-profile').click();await page.getByText('Dashboard test skill',{exact:false}).waitFor();
  await page.locator('[data-page="memory"]').click();await page.locator('[data-action="add-memory"]').click();await page.locator('#memory-form textarea[name="text"]').fill('Dashboard operations fixture memory.');await page.locator('#memory-form button.primary').click();await page.getByText('Dashboard operations fixture memory.').waitFor();await page.locator('[data-action="memory-edit"]').click();await page.locator('#memory-form textarea[name="text"]').fill('Edited dashboard operations fixture memory.');await page.locator('#memory-form input[name="permissions"]').fill('dashboard_test_agent');await page.locator('#memory-form button.primary').click();await page.getByText('Edited dashboard operations fixture memory.').waitFor();
  await page.locator('[data-page="settings"]').click();const policy=page.locator('[data-policy-tier="read"]');await policy.selectOption('ask');assert.equal((await (await fetch(base+'/api/policy')).json()).policy.tiers.read,'ask');
});
