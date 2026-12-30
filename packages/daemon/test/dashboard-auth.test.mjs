import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('dashboard API requires login and CSRF token for mutations', async t => {
  const dataDir=await mkdtemp(join(tmpdir(),'orca-dashboard-auth-'));
  const port=32000+Math.floor(Math.random()*12000), base=`http://127.0.0.1:${port}`;
  const daemon=spawn(process.execPath,['packages/daemon/src/server.mjs'],{env:{...process.env,ORCHESTRA_HOME:dataDir,ORCHESTRA_PORT:String(port),ORCHESTRA_DASHBOARD_PASSWORD:'unit-test-dashboard-password'},stdio:['ignore','pipe','pipe']});
  let logs='';daemon.stdout.on('data',x=>logs+=x);daemon.stderr.on('data',x=>logs+=x);
  t.after(async()=>{daemon.kill('SIGTERM');await Promise.race([new Promise(resolve=>daemon.once('exit',resolve)),new Promise(resolve=>setTimeout(resolve,3000))]);await rm(dataDir,{recursive:true,force:true});});
  let ready=false;for(let i=0;i<120;i++){try{if((await fetch(base+'/api/status')).ok){ready=true;break;}}catch{}await new Promise(resolve=>setTimeout(resolve,25));}assert.ok(ready,logs);
  assert.equal((await fetch(base+'/api/agents')).status,401);
  assert.equal((await (await fetch(base+'/api/auth/status')).json()).authenticated,false);
  const wrong=await fetch(base+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:'wrong-password'})});assert.equal(wrong.status,401);
  const login=await fetch(base+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:'unit-test-dashboard-password'})});assert.equal(login.status,200);const auth=await login.json(),cookie=login.headers.get('set-cookie').split(';')[0];
  assert.match(login.headers.get('set-cookie'),/HttpOnly/);assert.match(login.headers.get('set-cookie'),/SameSite=Strict/);
  assert.equal((await fetch(base+'/api/agents',{headers:{cookie}})).status,200);
  const denied=await fetch(base+'/api/settings/local_only',{method:'PUT',headers:{cookie,origin:base,'content-type':'application/json'},body:JSON.stringify({value:true})});assert.equal(denied.status,403);
  const allowed=await fetch(base+'/api/settings/local_only',{method:'PUT',headers:{cookie,origin:base,'x-csrf-token':auth.csrf_token,'content-type':'application/json'},body:JSON.stringify({value:true})});assert.equal(allowed.status,200);
  const created=await fetch(base+'/api/memories',{method:'POST',headers:{cookie,origin:base,'x-csrf-token':auth.csrf_token,'content-type':'application/json'},body:JSON.stringify({scope:'workspace',text:'Dashboard memory fixture'})});assert.equal(created.status,201);const memory=await created.json();
  const edited=await fetch(base+`/api/memories/${memory.id}`,{method:'PUT',headers:{cookie,origin:base,'x-csrf-token':auth.csrf_token,'content-type':'application/json'},body:JSON.stringify({text:'Edited dashboard memory fixture',expires_at:'2030-01-01T23:59:59.000Z',permissions:['researcher']})});assert.equal(edited.status,200);assert.equal((await edited.json()).expires_at,'2030-01-01T23:59:59.000Z');
  const memories=(await (await fetch(base+'/api/memories?limit=100',{headers:{cookie}})).json()).items;const editedMemory=memories.find(x=>x.id===memory.id);assert.equal(editedMemory.text,'Edited dashboard memory fixture');assert.equal(editedMemory.expires_at,'2030-01-01T23:59:59.000Z');assert.deepEqual(JSON.parse(editedMemory.permissions_json),['researcher']);
  const removed=await fetch(base+`/api/memories/${memory.id}`,{method:'DELETE',headers:{cookie,origin:base,'x-csrf-token':auth.csrf_token}});assert.equal(removed.status,200);
  const page=await fetch(base+'/');assert.match(page.headers.get('content-security-policy'),/form-action 'self'/);assert.equal(page.headers.get('x-frame-options'),'DENY');
  const passwordFile=await stat(join(dataDir,'dashboard.password')).catch(()=>null);assert.equal(passwordFile,null,'explicit environment password does not create a plaintext password file');
});

test('generated dashboard password is stored with owner-only permissions', async t=>{
  const dataDir=await mkdtemp(join(tmpdir(),'orca-dashboard-auth-generated-'));
  const port=32000+Math.floor(Math.random()*12000),base=`http://127.0.0.1:${port}`;
  const daemon=spawn(process.execPath,['packages/daemon/src/server.mjs'],{env:{...process.env,ORCHESTRA_HOME:dataDir,ORCHESTRA_PORT:String(port)},stdio:['ignore','pipe','pipe']});
  t.after(async()=>{daemon.kill('SIGTERM');await Promise.race([new Promise(resolve=>daemon.once('exit',resolve)),new Promise(resolve=>setTimeout(resolve,3000))]);await rm(dataDir,{recursive:true,force:true});});
  let ready=false;for(let i=0;i<120;i++){try{if((await fetch(base+'/api/status')).ok){ready=true;break;}}catch{}await new Promise(resolve=>setTimeout(resolve,25));}assert.ok(ready);
  const file=join(dataDir,'dashboard.password'),info=await stat(file),password=(await readFile(file,'utf8')).trim();assert.ok(password.length>=32);assert.equal(info.mode&0o077,0);
  const login=await fetch(base+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password})});assert.equal(login.status,200);
});
