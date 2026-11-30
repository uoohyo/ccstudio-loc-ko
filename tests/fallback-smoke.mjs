import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
const profile=process.argv[2], storage=path.join(profile,'localapp/CCStudioLanguagePack/ccstudio-loc-ko');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const setup=JSON.parse(await fs.readFile(path.join(storage,'bootstrap.json'),'utf8'));
assert.equal(setup.enabled,false);
const observed=path.join(profile,'observed.json');
const before=(await fs.stat(observed)).mtimeMs;
const shell=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
const child=spawn(shell,['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(storage,'start.ps1')],{stdio:'ignore'});child.unref();
let check;
for(let i=0;i<90;i++){
 const stat=await fs.stat(observed);
 if(stat.mtimeMs>before){const value=JSON.parse(await fs.readFile(observed,'utf8'));if(!value.managed){check=value;break;}}
 await pause(1000);
}
assert(check,'No standard-mode CCS observed');
assert.equal(path.resolve(check.workspace).toLowerCase(),path.resolve(setup.workspace).toLowerCase());
assert.equal(JSON.parse(await fs.readFile(path.join(storage,'last-run.json'),'utf8')).state,'closed');
await fs.writeFile(path.join(profile,'request.json'),JSON.stringify({id:Date.now(),command:'ccs.exit'}));
const result={fallbackPreservesWorkspace:true,managed:false,companionNotStarted:true};
await fs.writeFile(path.join(profile,'fallback-verification.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
