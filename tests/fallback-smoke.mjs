import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import sessionState from '../tools/session.cjs';
const profile=process.argv[2];
const pkg=JSON.parse(await fs.readFile(new URL('../package.json',import.meta.url),'utf8'));
const locations=sessionState.locations(path.join(profile,'localapp'),pkg,path.join(profile,'config'),profile);
const storage=locations.storage;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const setup=JSON.parse(await fs.readFile(path.join(storage,'bootstrap.json'),'utf8'));
assert.equal(setup.enabled,false);
const observed=path.join(profile,'observed.json');
const before=(await fs.stat(observed)).mtimeMs;
const shell=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
const child=spawn(shell,['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(storage,'start.ps1')],{env:{...process.env,LOCALAPPDATA:path.join(profile,'localapp')},stdio:'ignore'});child.unref();
let check, started;
try {
await fs.writeFile(path.join(profile,'request.json'),JSON.stringify({id:Date.now(),command:'test.activate'}));
for(let i=0;i<90;i++){
 const stat=await fs.stat(observed);
 if(stat.mtimeMs>before){
  let value;
  try { value=JSON.parse(await fs.readFile(observed,'utf8')); } catch(error) { if(!(error instanceof SyntaxError))throw error; }
  if(value){started=value;if(value.active&&!value.managed){check=value;break;}}
 }
 await pause(1000);
}
assert(check,'No standard-mode CCS observed');
assert.equal(path.resolve(check.workspace).toLowerCase(),path.resolve(setup.workspace).toLowerCase());
assert.equal(JSON.parse(await fs.readFile(path.join(storage,'last-run.json'),'utf8')).state,'closed');
assert.equal(await sessionState.liveSession(locations.guard),undefined,'Disabled shortcut must not acquire companion ownership');
} finally {
 await fs.writeFile(path.join(profile,'request.json'),JSON.stringify({id:Date.now(),command:'ccs.exit'}));
 if(started) {
  for(let i=0;i<40 && sessionState.alive(Number(started.parentPid));i++)await pause(500);
  assert.equal(sessionState.alive(Number(started.parentPid)),false,'Fallback CCS backend must exit normally');
 }
}
const result={fallbackPreservesWorkspace:true,extensionActivated:true,managed:false,companionNotStarted:true,backendExited:true};
await fs.writeFile(path.join(profile,'fallback-verification.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
