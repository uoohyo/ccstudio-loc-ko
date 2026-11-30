import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { CdpPipe } from '../tools/pipe.mjs';

const [exe, vsix, profile] = process.argv.slice(2);
assert.equal(process.platform, 'win32');
assert(exe && vsix && profile, 'Usage: node tests/automatic-smoke.mjs <ccstudio.exe> <vsix> <new-profile>');
await fs.mkdir(profile); // A fresh profile prevents access to an existing user workspace.
const config = path.join(profile, 'config');
const driver = path.join(config, 'plugins', 'localization-test-driver');
const request = path.join(profile, 'request.json');
const observed = path.join(profile, 'observed.json');
const consumed = path.join(profile, 'consumed.txt');
const storage = path.join(profile, 'localapp', 'CCStudioLanguagePack', 'ccstudio-loc-ko');
await fs.mkdir(driver, { recursive: true });
await fs.mkdir(path.join(profile, 'workspace'));
await fs.writeFile(path.join(config, 'settings.json'), JSON.stringify({'security.workspace.trust.startupPrompt':'once'}));
await fs.writeFile(path.join(driver, 'package.json'), JSON.stringify({ name:'localization-test-driver',publisher:'local-test',version:'0.0.1',engines:{vscode:'*'},main:'index.cjs',activationEvents:['*'],capabilities:{untrustedWorkspaces:{supported:true}} }));
await fs.writeFile(path.join(driver, 'index.cjs'), `const v=require('vscode'),fs=require('fs');
exports.activate=context=>{let last=fs.existsSync(${JSON.stringify(consumed)})?Number(fs.readFileSync(${JSON.stringify(consumed)},'utf8')):undefined;
const timer=setInterval(async()=>{try{
const target=v.extensions.getExtension('uoohyo.ccstudio-loc-ko');
fs.writeFileSync(${JSON.stringify(observed)},JSON.stringify({pid:process.pid,managed:process.env.CCSTUDIO_LOC_MANAGED==='1',active:target?.isActive,appName:v.env.appName,appRoot:v.env.appRoot,configDir:process.env.THEIA_CONFIG_DIR,localApp:process.env.LOCALAPPDATA,parentPid:process.env.THEIA_PARENT_PID,globalStorage:context.globalStorageUri.fsPath,executable:process.execPath,electron:process.versions.electron,archiveExists:fs.existsSync('C:\\ti\\ccs2110\\ccs\\theia\\resources\\app.asar'),workspace:v.workspace.workspaceFolders?.[0]?.uri.fsPath}));
if(!fs.existsSync(${JSON.stringify(request)}))return;
const r=JSON.parse(fs.readFileSync(${JSON.stringify(request)},'utf8'));
if(r.id===last)return;last=r.id;fs.writeFileSync(${JSON.stringify(consumed)},String(last));
if(!['ccstudioLoc.enable','ccstudioLoc.disable','ccs.relaunch','ccs.exit'].includes(r.command))throw Error('Invalid test command');
await v.commands.executeCommand(r.command);
}catch(e){fs.writeFileSync(${JSON.stringify(path.join(profile,'driver-error.txt'))},String(e.stack));}},500);
context.subscriptions.push({dispose:()=>clearInterval(timer)});};`);
const env={...process.env,THEIA_CONFIG_DIR:config,THEIA_CACHE_ROOT_DIR:profile,LOCALAPPDATA:path.join(profile,'localapp')};
delete env.CCSTUDIO_LOC_MANAGED; delete env.CCSTUDIO_LOC_ROOT; delete env.THEIA_PARENT_PID; delete env.ELECTRON_RUN_AS_NODE;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function read(file){try{return JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if(e.code==='ENOENT'||e instanceof SyntaxError)return;throw e;}}
async function until(fn,label){for(let i=0;i<150;i++){const result=await fn();if(result)return result;await pause(1000);}throw Error('Timed out: '+label);}
function start(inspect=false){return spawn(exe,[...(inspect?['--remote-debugging-pipe']:[]),`--electronUserData=${path.join(profile,'electron')}`,path.join(profile,'workspace')],{env,stdio:inspect?['ignore','ignore','ignore','pipe','pipe']:'ignore'});}
let id=0;
async function command(command){await fs.writeFile(request,JSON.stringify({id:++id,command}));}
async function ready(previous){return until(async()=>{const s=await read(path.join(storage,'last-run.json'));const o=await read(observed);return s?.state==='applied'&&s.ccsPid!==previous&&o?.managed&&o.active&&s;},'managed translated session');}
const initial=start(true);
const pipe=new CdpPipe(initial.stdio[4],initial.stdio[3]);
const evidence=[];
try{
 let session;
 await until(async()=>{
  if(!session){const t=(await pipe.call('Target.getTargets')).targetInfos.find(x=>x.type==='page'&&x.url.includes('/app.asar/lib/frontend/index.html'));if(t)session=(await pipe.call('Target.attachToTarget',{targetId:t.targetId,flatten:true})).sessionId;}
  if(!session)return false;
  const r=await pipe.call('Runtime.evaluate',{expression:`!!window.theia?.container && !!window.theia.container.get(window.theia['@theia/core/lib/common/command'].CommandRegistry).getCommand('workbench.extensions.command.installFromVSIX')`,returnByValue:true},session);
  return r.result?.value;
 },'initial CCS');
 await pipe.call('Runtime.evaluate',{expression:`[...document.querySelectorAll('button')].find(b=>/No, I don.t trust|아니요/.test(b.innerText))?.click()`},session);
 const installed=await pipe.call('Runtime.evaluate',{expression:`window.theia.container.get(window.theia['@theia/core/lib/common/command'].CommandRegistry).executeCommand('workbench.extensions.command.installFromVSIX',{scheme:'file',authority:'',query:'',fragment:'',path:${JSON.stringify(decodeURIComponent(pathToFileURL(vsix).pathname))}}).then(()=>true)`,returnByValue:true,awaitPromise:true},session);
 assert(!installed.exceptionDetails,JSON.stringify(installed.exceptionDetails));
 await until(async()=> {
  await pipe.call('Runtime.evaluate',{expression:`[...document.querySelectorAll('button')].find(b=>/No, I don.t trust|아니요/.test(b.innerText))?.click()`},session);
  const seen=await read(observed);
  return seen?.active;
 },'extension activation');
 console.log('Installed and activated',await read(observed));
 await until(async()=> {
  const notice=await pipe.call('Runtime.evaluate',{expression:`[...document.querySelectorAll('button')].some(b=>b.textContent.trim()==='적용하고 다시 시작')`,returnByValue:true},session);
  return notice.result?.value;
 },'setup notification button');
 assert.equal(initial.exitCode,null,'Setup notification must not close CCS');
 assert.equal(await read(path.join(storage,'bootstrap.json')),undefined,'Setup must wait for the button');
 const screenshot=await pipe.call('Page.captureScreenshot',{},session);
 await fs.writeFile(path.join(profile,'setup-prompt.png'),Buffer.from(screenshot.data,'base64'));
 const clicked=await pipe.call('Runtime.evaluate',{expression:`(() => {const button=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='적용하고 다시 시작');button?.click();return !!button;})()`,returnByValue:true},session);
 assert.equal(clicked.result?.value,true,'Click the real setup notification button');
 await fs.writeFile(path.join(profile,'prompt-verification.json'),JSON.stringify({promptVisible:true,setupAbsentBeforeClick:true,ccsRunningBeforeClick:true,buttonClicked:true},null,2));

 let current=await ready(); evidence.push({step:'setup-button',...current});console.log('Setup button restart',current);
 await command('ccs.relaunch');
 current=await ready(current.ccsPid); evidence.push({step:'ccs-relaunch',...current});console.log('CCS relaunch',current);
 await fs.unlink(request);
 await command('ccs.exit');
 await until(async()=> (await read(path.join(storage,'last-run.json')))?.state==='closed','normal close');
 await fs.unlink(request);
 start();
 current=await ready(current.ccsPid);evidence.push({step:'normal-launch',...current});console.log('Normal launch rerouted',current);
 await command('ccs.exit');
 await until(async()=> (await read(path.join(storage,'last-run.json')))?.state==='closed','close before shortcut');
 await fs.unlink(request);
 const powershell=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
 function shortcut(){const p=spawn(powershell,['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(storage,'start.ps1')],{env,stdio:'ignore'});p.unref();}
 shortcut();
 current=await ready(current.ccsPid);evidence.push({step:'shortcut-script',...current});console.log('Shortcut script',current);
 await command('ccstudioLoc.disable');
 await until(async()=> (await read(path.join(storage,'last-run.json')))?.state==='disabled','disable without closing CCS');
 process.kill(current.ccsPid,0);
 assert.equal((await read(path.join(storage,'bootstrap.json'))).enabled,false);
 evidence.push({step:'disabled',ccsStillRunning:true});
 await fs.unlink(request);
 await command('ccs.exit');
 await until(async()=> (await read(path.join(storage,'last-run.json')))?.state==='closed','final close');
 await fs.unlink(request);
 const setup=await read(path.join(storage,'bootstrap.json'));
 const overlayFile=path.join(setup.extensionRoot,'translations/ccs-overlay.json');
 const original=await fs.readFile(overlayFile,'utf8');
 try {
  const broken=JSON.parse(original);broken.menus=null;
  await fs.writeFile(overlayFile,JSON.stringify(broken));
  setup.enabled=true;await fs.writeFile(path.join(storage,'bootstrap.json'),JSON.stringify(setup));
  shortcut();
  const failure=await until(async()=>{const s=await read(path.join(storage,'last-run.json'));return s?.state==='error'&&s;},'injected translation failure');
  await pause(2000);process.kill(failure.ccsPid,0);
  evidence.push({step:'translation-error',ccsStillRunning:true});
  await command('ccs.exit');
  await until(async()=> (await read(path.join(storage,'last-run.json')))?.state==='closed','close after translation error');
 } finally {
  await fs.writeFile(overlayFile,original);
  setup.enabled=false;await fs.writeFile(path.join(storage,'bootstrap.json'),JSON.stringify(setup));
 }
 await fs.writeFile(path.join(profile,'automatic-verification.json'),JSON.stringify(evidence,null,2));
 console.log('PASSED',JSON.stringify(evidence));
}catch(error){
 console.error('Observed',await read(observed));
 console.error('Status',await read(path.join(storage,'last-run.json')));
 for(const f of [path.join(profile,'driver-error.txt'),path.join(storage,'last-run.log')]){
  try{console.error((await fs.readFile(f,'utf8')).slice(-3000));}catch{}
 }
 throw error;
}finally{
 // Request a normal exit only through this isolated profile's test extension.
 await command('ccs.exit').catch(()=>{});
 pipe.close();for(const stream of initial.stdio)stream?.destroy();initial.unref();
}
