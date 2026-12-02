import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { CdpPipe } from '../tools/pipe.mjs';
import sessionState from '../tools/session.cjs';
import { isolatedMcpSettings } from './profile-settings.mjs';

const [exe, vsix, profile, otherVsix, portMode, previousVsix] = process.argv.slice(2);
const expectedVersion = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8')).version;
let previousVersion;
assert(!portMode || portMode === 'default-mcp-ports', 'Unknown MCP port mode');
assert(exe && vsix && profile, 'Usage: node tests/automatic-smoke.mjs <ccstudio-executable> <vsix> <new-profile>');
await fs.mkdir(profile); // A fresh profile prevents access to an existing user workspace.
const config = path.join(profile, 'config');
const driver = path.join(config, 'plugins', 'localization-test-driver');
const request = path.join(profile, 'request.json');
const observed = path.join(profile, 'observed.json');
const consumed = path.join(profile, 'consumed.txt');
const localApp = process.platform === 'win32' ? path.join(profile, 'localapp') : undefined;
const storage = sessionState.locations(localApp, {publisher:'uoohyo',name:'ccstudio-loc-ko'}, config, profile).storage;
const bridge = fileURLToPath(new URL('./inspection-bridge.cjs',import.meta.url));
await sessionState.ensureDirectory(driver);
await fs.mkdir(path.join(profile, 'workspace'));
const mcpSettings = portMode === 'default-mcp-ports' ? {'c2000-idea.mcp.port':55000,'c2000-idea.ideaMcp.port':55001} : await isolatedMcpSettings();
const preservedSettings = {...mcpSettings,'editor.fontSize':15,'files.autoSave':'off'};
await fs.writeFile(path.join(config, 'settings.json'), JSON.stringify({...preservedSettings,'security.workspace.trust.startupPrompt':'once','files.hotExit':'off'}));
const recommendations = JSON.stringify({recommendations:['example.preserved-recommendation']});
await fs.mkdir(path.join(profile,'workspace','.vscode'));
await fs.writeFile(path.join(profile,'workspace','.vscode','extensions.json'),recommendations);
await fs.writeFile(path.join(driver, 'package.json'), JSON.stringify({ name:'localization-test-driver',publisher:'local-test',version:'0.0.1',engines:{vscode:'*'},main:'index.cjs',activationEvents:['*'],capabilities:{untrustedWorkspaces:{supported:true}} }));
await fs.writeFile(path.join(driver, 'index.cjs'), `const v=require('vscode'),fs=require('fs');
exports.activate=context=>{process.env.NODE_OPTIONS='--require='+JSON.stringify(${JSON.stringify(bridge)});process.env.CCSTUDIO_LOC_TEST_PROFILE=${JSON.stringify(profile)};let last=fs.existsSync(${JSON.stringify(consumed)})?Number(fs.readFileSync(${JSON.stringify(consumed)},'utf8')):undefined;
const timer=setInterval(async()=>{try{
const target=v.extensions.getExtension('uoohyo.ccstudio-loc-ko');
fs.writeFileSync(${JSON.stringify(observed)},JSON.stringify({pid:process.pid,managed:process.env.CCSTUDIO_LOC_MANAGED==='1',active:target?.isActive,version:target?.packageJSON.version,otherActive:v.extensions.getExtension('example.ccstudio-loc-fr')?.isActive,dirtyTestContent:v.workspace.textDocuments.some(d=>d.isDirty&&d.getText()==='CCStudio localization cancellation test'),token:process.env.CCSTUDIO_LOC_SESSION,language:v.env.language,owner:process.env.CCSTUDIO_LOC_OWNER,appName:v.env.appName,appRoot:v.env.appRoot,configDir:process.env.THEIA_CONFIG_DIR,localApp:process.env.LOCALAPPDATA,parentPid:process.env.THEIA_PARENT_PID,globalStorage:context.globalStorageUri.fsPath,executable:process.execPath,cwd:process.cwd(),electron:process.versions.electron,workspace:v.workspace.workspaceFolders?.[0]?.uri.fsPath}));
if(!fs.existsSync(${JSON.stringify(request)}))return;
const r=JSON.parse(fs.readFileSync(${JSON.stringify(request)},'utf8'));
if(r.id===last)return;last=r.id;fs.writeFileSync(${JSON.stringify(consumed)},String(last));
if(r.command==='test.activate'){await target.activate();return;}
if(r.command==='test.dirty'){await v.window.showTextDocument(await v.workspace.openTextDocument({content:'CCStudio localization cancellation test'}));return;}
if(!['uoohyo.ccstudio-loc-ko.enable','uoohyo.ccstudio-loc-ko.disable','ccs.relaunch','ccs.exit','workbench.action.revertAndCloseActiveEditor'].includes(r.command))throw Error('Invalid test command');
await v.commands.executeCommand(r.command);
}catch(e){fs.writeFileSync(${JSON.stringify(path.join(profile,'driver-error.txt'))},String(e.stack));}},500);
context.subscriptions.push({dispose:()=>clearInterval(timer)});};`);
const env={...process.env,THEIA_CONFIG_DIR:config,THEIA_CACHE_ROOT_DIR:profile,THEIA_PLUGINS:`local-dir:${path.dirname(driver)}`};
if (localApp) env.LOCALAPPDATA = localApp; else delete env.LOCALAPPDATA;
delete env.CCSTUDIO_LOC_OWNER; delete env.CCSTUDIO_LOC_SESSION; delete env.CCSTUDIO_LOC_MANAGED; delete env.CCSTUDIO_LOC_ROOT; delete env.THEIA_PARENT_PID; delete env.ELECTRON_RUN_AS_NODE;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function read(file){try{return JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if(e.code==='ENOENT'||e instanceof SyntaxError)return;throw e;}}
async function until(fn,label){for(let i=0;i<360;i++){const result=await fn();if(result)return result;await pause(1000);}throw Error('Timed out: '+label);}
function start(inspect=false){return spawn(exe,[...(inspect?['--remote-debugging-pipe']:[]),`--electronUserData=${path.join(profile,'electron')}`,path.join(profile,'workspace')],{env,stdio:inspect?['ignore','ignore','inherit','pipe','pipe']:['ignore','ignore','inherit']});}
let id=0;
async function command(command){await fs.writeFile(request,JSON.stringify({id:++id,command}));}
async function ready(previous,wantedOwner='uoohyo.ccstudio-loc-ko'){
 const [publisher,name]=wantedOwner.split('.');
 const locations=sessionState.locations(localApp,{publisher,name},config,profile);
 return until(async()=>{const s=await read(path.join(locations.storage,'last-run.json'));const o=await read(observed);const g=await read(locations.guard);return s?.state==='applied'&&s.ccsPid!==previous&&g?.ccsPid===s.ccsPid&&g.owner===wantedOwner&&g.backendPid===Number(o?.parentPid)&&g.token===o?.token&&o?.managed&&(wantedOwner==='uoohyo.ccstudio-loc-ko'?o.active:o.otherActive)&&s;},'managed translated session '+wantedOwner);
}
async function mcpPorts() {
 if (process.platform !== 'win32') return [];
 const script = `$ErrorActionPreference='Stop'; ConvertTo-Json -Compress -InputObject @(Get-NetTCPConnection -State Listen | Where-Object {$_.LocalPort -in ${Object.values(mcpSettings).join(',')}} | Select-Object LocalAddress,LocalPort,OwningProcess)`;
 const {stdout} = await promisify(execFile)('powershell.exe',['-NoProfile','-Command',script],{windowsHide:true});
 return JSON.parse(stdout);
}
assert.deepEqual(await mcpPorts(),[],'Test MCP ports must be free; close the owning CCS normally before using default-mcp-ports');
const initial=start(true);
const pipe=new CdpPipe(initial.stdio[4],initial.stdio[3],300000);
pipe.onEvent=message=>{if(message.method==='Runtime.exceptionThrown')console.error('Renderer exception',JSON.stringify(message.params));};
const evidence=[];
async function record(entry) {
 if (entry.report) assert.deepEqual(entry.report.mismatches, [], 'Overlay source mismatch after '+entry.step);
 // Fixed C2000 MCP ports belong to the Windows installation used by this test.
 const ports = process.platform === 'win32' ? await until(async()=>{
  const rows=await mcpPorts(), o=await read(observed);
  return rows.length===2 && rows.every(row=>row.OwningProcess===o?.pid) && rows;
 },'MCP ownership after '+entry.step) : undefined;
 const settings=await read(path.join(config,'settings.json'));
 for(const [key,value] of Object.entries(preservedSettings))assert.equal(settings[key],value,'User setting preserved: '+key);
 assert.equal(await fs.readFile(path.join(profile,'workspace','.vscode','extensions.json'),'utf8'),recommendations);
 const log=await fs.readFile(path.join(config,'ccs_theia.log'),'utf8');
 assert(!/EADDRINUSE/.test(log),'MCP port collision in CCS log after '+entry.step);
 await sessionState.ensureDirectory(path.join(profile,'step-logs'));
 await fs.writeFile(path.join(profile,'step-logs',entry.step+'.log'),log);
 evidence.push({...entry,mcpPorts:ports,settingsPreserved:true,recommendationsPreserved:true});
 await fs.writeFile(path.join(profile,'automatic-verification.json'),JSON.stringify(evidence,null,2));
}
try{
 let session;
 await until(async()=>{
  if(!session){const t=(await pipe.call('Target.getTargets',{},undefined,300000)).targetInfos.find(x=>x.type==='page'&&x.url.includes('/app.asar/lib/frontend/index.html'));if(t){session=(await pipe.call('Target.attachToTarget',{targetId:t.targetId,flatten:true},undefined,300000)).sessionId;await pipe.call('Runtime.enable',{},session);}}
  if(!session)return false;
  const r=await pipe.call('Runtime.evaluate',{expression:`!!window.theia?.container && !!window.theia.container.get(window.theia['@theia/core/lib/common/command'].CommandRegistry).getCommand('workbench.extensions.command.installFromVSIX')`,returnByValue:true},session,300000);
  return r.result?.value;
 },'initial CCS');
 await pipe.call('Runtime.evaluate',{expression:`[...document.querySelectorAll('button')].find(b=>/No, I don.t trust|아니요/.test(b.innerText))?.click()`},session);
 if(previousVsix) {
  const old=await pipe.call('Runtime.evaluate',{expression:`window.theia.container.get(window.theia['@theia/core/lib/common/command'].CommandRegistry).executeCommand('workbench.extensions.command.installFromVSIX',{scheme:'file',authority:'',query:'',fragment:'',path:${JSON.stringify(decodeURIComponent(pathToFileURL(previousVsix).pathname))}}).then(()=>true)`,returnByValue:true,awaitPromise:true},session);
  assert(!old.exceptionDetails,JSON.stringify(old.exceptionDetails));
  previousVersion = await until(async()=> {
   await pipe.call('Runtime.evaluate',{expression:`[...document.querySelectorAll('button')].find(b=>/No, I don.t trust|아니요/.test(b.innerText))?.click()`},session);
   const version=(await read(observed))?.version;return version && version!==expectedVersion && version;
  },'prior extension installed');
 }
 const installed=await pipe.call('Runtime.evaluate',{expression:`window.theia.container.get(window.theia['@theia/core/lib/common/command'].CommandRegistry).executeCommand('workbench.extensions.command.installFromVSIX',{scheme:'file',authority:'',query:'',fragment:'',path:${JSON.stringify(decodeURIComponent(pathToFileURL(vsix).pathname))}}).then(()=>true)`,returnByValue:true,awaitPromise:true},session);
 assert(!installed.exceptionDetails,JSON.stringify(installed.exceptionDetails));
 if(previousVsix) {
  await pipe.call('Runtime.evaluate',{expression:`void window.theia.container.get(window.theia['@theia/core/lib/common/command'].CommandRegistry).executeCommand('view.reload')`},session);
  await pause(3000);
 }
 await until(async()=> {
  await pipe.call('Runtime.evaluate',{expression:`[...document.querySelectorAll('button')].find(b=>/No, I don.t trust|아니요/.test(b.innerText))?.click()`},session);
  const seen=await read(observed);
  return seen?.active && seen.version===expectedVersion;
 },'extension activation');
 console.log('Installed and activated',await read(observed));
 if(previousVsix) {
  // An upgrade preserves the previous version's dismissed setup notification.
  await pipe.call('Runtime.evaluate',{expression:`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='나중에')?.click()`},session);
  await command('uoohyo.ccstudio-loc-ko.enable');
 }
 await until(async()=> {
  const notice=await pipe.call('Runtime.evaluate',{expression:`[...document.querySelectorAll('button')].some(b=>b.textContent.trim()==='적용하고 다시 시작')`,returnByValue:true},session);
  return notice.result?.value;
 },'setup notification button');
 assert.equal(initial.exitCode,null,'Setup notification must not close CCS');
 assert.equal(await read(path.join(storage,'bootstrap.json')),undefined,'Setup must wait for the button');
 const clicked=await pipe.call('Runtime.evaluate',{expression:`(() => {const button=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='적용하고 다시 시작');button?.click();return !!button;})()`,returnByValue:true},session);
 assert.equal(clicked.result?.value,true,'Click the real setup notification button');
 await fs.writeFile(path.join(profile,'prompt-verification.json'),JSON.stringify({promptVisible:true,setupAbsentBeforeClick:true,ccsRunningBeforeClick:true,buttonClicked:true},null,2));

 if(previousVsix) evidence.push({step:`upgrade-${previousVersion}-to-${expectedVersion}`,previousCompanionEnabled:false,version:(await read(observed)).version});
 let current=await ready(); await record({step:'setup-button',...current});console.log('Setup button restart',current);
 let inspectId=0;
 async function inspect(method,params={}) {
  const requestId=Date.now()+ ++inspectId;
  await fs.writeFile(path.join(profile,'inspect-request.json'),JSON.stringify({id:requestId,pid:current.ccsPid,method,params}));
  const response=await until(async()=>{const r=await read(path.join(profile,'inspect-response.json'));return r?.id===requestId&&r;},method);
  assert(!response.error,response.error);return response.result;
 }
 async function evaluate(expression) {
  const r=await inspect('Runtime.evaluate',{expression,returnByValue:true});
  assert(!r.exceptionDetails,JSON.stringify(r.exceptionDetails));return r.result?.value;
 }
 async function clickButton(text) {
  return evaluate(`(() => {const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(text)});b?.click();return !!b;})()`);
 }
 async function chooseLanguage(locale) {
  await inspect('Page.bringToFront');
  await evaluate(`(() => {const t=window.theia;const c=t.container.get(t['@theia/core/lib/common/command'].CommandRegistry);void c.executeCommand(t['@theia/core/lib/browser/common-commands'].CommonCommands.CONFIGURE_DISPLAY_LANGUAGE.id);return true;})()`);
  await until(async()=> evaluate(`[...document.querySelectorAll('.quick-input-widget input')].some(e=>e.offsetParent!==null && e===document.activeElement)`),'native language picker');
  await inspect('Input.dispatchKeyEvent',{type:'keyDown',key:'a',code:'KeyA',windowsVirtualKeyCode:65,modifiers:process.platform==='darwin'?4:2});
  await inspect('Input.dispatchKeyEvent',{type:'keyUp',key:'a',code:'KeyA',windowsVirtualKeyCode:65,modifiers:process.platform==='darwin'?4:2});
  await inspect('Input.insertText',{text:locale==='en'?'English':locale==='fr'?'Français':'한국어'});
  await pause(500);
  await inspect('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  await inspect('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  await until(async()=>evaluate(`(() => {const b=[...document.querySelectorAll('button')].find(b=>/다시 시작|Restart/.test(b.textContent));b?.click();return !!b;})()`),'native restart confirmation');
  await until(async()=> (await read(observed))?.language===locale,'display language '+locale);
 }
 await evaluate(`(() => {window.__ccstudioLocTestReload=true;const t=window.theia;void t.container.get(t['@theia/workspace/lib/browser/workspace-trust-service'].WorkspaceTrustService).requestWorkspaceTrust();return true;})()`);
 await until(async()=>evaluate(`(() => {const b=[...document.querySelectorAll('.dialogBlock button')].find(b=>/^(예,|Yes,)/.test(b.textContent.trim()));b?.click();return !!b;})()`),'workspace trust confirmation');
 await until(async()=>evaluate(`(() => {const b=[...document.querySelectorAll('.dialogBlock button')].find(b=>/다시 시작|Restart/.test(b.textContent));b?.click();return !!b;})()`),'trust restart confirmation');
 await until(async()=>evaluate(`(() => {const t=window.theia;if(!t?.container||window.__ccstudioLocTestReload||!window.__ccstudioLocOverlay||t.container.get(t['@theia/core/lib/browser/frontend-application-state'].FrontendApplicationStateService).state!=='ready')return false;return t.container.get(t['@theia/workspace/lib/browser/workspace-trust-service'].WorkspaceTrustService).currentTrust===true&&t.container.get(t['@theia/core/lib/common/command'].CommandRegistry).getCommand('ccs.buildProjects')?.label==='프로젝트 빌드';})()`),'overlay after workspace trust reload');
 await record({step:'workspace-trust-reload',ccsPid:current.ccsPid,translated:true});
 await chooseLanguage('en');
 await until(async()=> (await read(path.join(storage,'bootstrap.json')))?.enabled===false,'different language disables companion');
 process.kill(current.ccsPid,0);
 await record({step:'display-language-en',language:'en',companionDisabled:true});
 await chooseLanguage('ko');
 current=await ready(current.ccsPid);
 await record({step:'native-language-ko-one-confirmation',...current});
 await command('uoohyo.ccstudio-loc-ko.disable');
 await until(async()=> (await read(observed))?.language==='en','manual disable changes display language to English');
 assert.equal((await read(path.join(storage,'bootstrap.json'))).enabled,false);
 await record({step:'manual-disable-english',ccsPid:current.ccsPid});
 await command('uoohyo.ccstudio-loc-ko.enable');
 await until(async()=>evaluate(`[...document.querySelectorAll('button')].some(b=>b.textContent.trim()==='적용하고 다시 시작')`),'enable confirmation');
 assert.equal((await read(path.join(storage,'bootstrap.json'))).enabled,false);
 assert(await clickButton('적용하고 다시 시작'));
 current=await ready(current.ccsPid);
 await record({step:'manual-enable-confirmation',...current});
 if(otherVsix) {
  const installed=await inspect('Runtime.evaluate',{expression:`window.theia.container.get(window.theia['@theia/core/lib/common/command'].CommandRegistry).executeCommand('workbench.extensions.command.installFromVSIX',{scheme:'file',authority:'',query:'',fragment:'',path:${JSON.stringify(decodeURIComponent(pathToFileURL(otherVsix).pathname))}}).then(()=>true)`,awaitPromise:true,returnByValue:true});
  assert(!installed.exceptionDetails,JSON.stringify(installed.exceptionDetails));
  await until(async()=> (await read(observed))?.otherActive,'French template activation');
  await chooseLanguage('fr');
  current=await ready(current.ccsPid,'example.ccstudio-loc-fr');
  assert.equal(await evaluate(`window.theia.container.get(window.theia['@theia/core/lib/common/command'].CommandRegistry).getCommand('ccs.buildProjects').label`),'[FR] Build Projects');
  await command('uoohyo.ccstudio-loc-ko.disable');
  await pause(3000);
  assert.equal((await read(observed)).language,'fr');
  await record({step:'french-handoff-and-inactive-ko-disable',ccsPid:current.ccsPid,language:'fr'});
  await chooseLanguage('ko');
  current=await ready(current.ccsPid);
  assert.equal(await evaluate(`window.theia.container.get(window.theia['@theia/core/lib/common/command'].CommandRegistry).getCommand('ccs.buildProjects').label`),'프로젝트 빌드');
  await record({step:'korean-handoff',...current});
 }
 await command('test.dirty');
 await until(async()=> (await read(observed))?.dirtyTestContent,'unsaved test editor');
 await command('ccs.relaunch');
 await until(async()=>evaluate(`[...document.querySelectorAll('.dialogBlock button')].some(b=>/^(취소|Cancel)$/.test(b.textContent.trim()))`),'native unsaved changes dialog');
 assert(await evaluate(`(() => {const b=[...document.querySelectorAll('.dialogBlock button')].find(b=>/^(취소|Cancel)$/.test(b.textContent.trim()));b?.click();return !!b;})()`));
 await until(async()=> evaluate('!window.__ccstudioLocRestart'),'cancelled restart');
 await pause(2500);
 process.kill(current.ccsPid,0);
 assert.equal((await read(observed)).dirtyTestContent,true);
 assert.equal(await evaluate(`!!window.__ccstudioLocRestart`),false,'Cancelled shutdown hook is restored');
 await record({step:'dirty-restart-cancelled',ccsPid:current.ccsPid,unsavedContentPreserved:true});
 await command('workbench.action.revertAndCloseActiveEditor');
 await until(async()=> (await read(observed))?.dirtyTestContent===false,'discard isolated test editor');
 await command('ccs.relaunch');
 current=await ready(current.ccsPid); await record({step:'ccs-relaunch',...current});console.log('CCS relaunch',current);
 await fs.unlink(request);
 await command('ccs.exit');
 await until(async()=> (await read(path.join(storage,'last-run.json')))?.state==='closed','normal close');
 await fs.unlink(request);
 start();
 current=await ready(current.ccsPid);await record({step:'normal-launch',...current});console.log('Normal launch rerouted',current);
 await command('ccs.exit');
 await until(async()=> (await read(path.join(storage,'last-run.json')))?.state==='closed','close before shortcut');
 await fs.unlink(request);
 async function shortcut(){
  const setup=await read(path.join(storage,'bootstrap.json'));
  const inspectEnv={...env,NODE_OPTIONS:'--require='+JSON.stringify(bridge),CCSTUDIO_LOC_TEST_PROFILE:profile};
  const p=process.platform==='win32'
   ? spawn(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(storage,'start.ps1')],{env:inspectEnv,stdio:'ignore'})
   : setup.enabled ? spawn(setup.node,[path.join(setup.extensionRoot,'tools','bootstrap.cjs'),path.join(storage,'bootstrap.json')],{env:inspectEnv,stdio:'ignore'}) : start();
  p.unref();
 }
 await shortcut();
 current=await ready(current.ccsPid);await record({step:'shortcut-script',...current});console.log('Shortcut script',current);
 const shortcutSession = await read(observed);
 await shortcut(); await shortcut();
 await pause(5000);
 assert.equal((await ready()).ccsPid,current.ccsPid,'Repeated shortcuts must reuse the running session');
 assert.equal((await read(observed)).pid,shortcutSession.pid,'Repeated shortcuts must not start another extension host');
 await record({step:'repeated-shortcut',ccsPid:current.ccsPid});
 await command('uoohyo.ccstudio-loc-ko.disable');
 await until(async()=> (await read(path.join(storage,'last-run.json')))?.state==='disabled','disable without closing CCS');
 process.kill(current.ccsPid,0);
 assert.equal((await read(path.join(storage,'bootstrap.json'))).enabled,false);
 await record({step:'disabled',ccsStillRunning:true});
 await until(async()=>evaluate(`(() => {const t=window.theia;return !!t?.container && t['@theia/core/lib/common/nls'].nls.locale==='en' && t.container.get(t['@theia/core/lib/browser/frontend-application-state'].FrontendApplicationStateService).state==='ready';})()`),'English workbench ready before closing');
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
  await shortcut();
  const failure=await until(async()=>{const s=await read(path.join(storage,'last-run.json'));return s?.state==='error'&&s;},'injected translation failure');
  await pause(2000);process.kill(failure.ccsPid,0);
  await record({step:'translation-error',ccsStillRunning:true});
  await command('ccs.exit');
  await until(async()=> (await read(path.join(storage,'last-run.json')))?.state==='closed','close after translation error');
 } finally {
  await fs.writeFile(overlayFile,original);
  setup.enabled=false;await fs.writeFile(path.join(storage,'bootstrap.json'),JSON.stringify(setup));
 }
 setup.enabled=true;await fs.writeFile(path.join(storage,'bootstrap.json'),JSON.stringify(setup));
 await shortcut();current=await ready();
 const locations=sessionState.locations(localApp,{publisher:'uoohyo',name:'ccstudio-loc-ko'},config,profile);
 const beforeKill=await read(locations.guard);
 const beforeHost=await read(observed);
 process.kill(beforeKill.launcherPid,'SIGKILL');
 await until(()=>!sessionState.alive(beforeKill.launcherPid),'companion terminated');
 await pause(2000);
 if(sessionState.alive(beforeKill.ccsPid)||sessionState.alive(beforeKill.backendPid)) {
  assert.equal((await sessionState.liveSession(locations.guard)).orphaned,true);
  await shortcut();await pause(4000);
  assert.equal((await read(locations.guard)).token,beforeKill.token,'No new owner while CCS survives');
  assert.equal((await read(observed)).pid,beforeHost.pid,'No duplicate extension host');
  await record({step:'terminated-companion-surviving-ccs',ccsPid:beforeKill.ccsPid,duplicatePrevented:true});
  await command('ccs.exit');
  await until(()=>!sessionState.alive(beforeKill.ccsPid)&&!sessionState.alive(beforeKill.backendPid),'orphaned CCS normal close');
 } else evidence.push({step:'terminated-companion',ccsExited:true});
 await fs.unlink(request).catch(()=>{});
 await shortcut();current=await ready(beforeKill.ccsPid);
 await record({step:'recovery-after-companion-termination',...current});
 await command('uoohyo.ccstudio-loc-ko.disable');
 await until(async()=> (await read(path.join(storage,'last-run.json')))?.state==='disabled','disable before uninstall');
 await until(async()=>evaluate(`(() => {const t=window.theia;return !!t?.container && t['@theia/core/lib/common/nls'].nls.locale==='en' && t.container.get(t['@theia/core/lib/browser/frontend-application-state'].FrontendApplicationStateService).state==='ready';})()`),'English workbench ready before uninstall');
 const removed=await inspect('Runtime.evaluate',{expression:`(async () => {const t=window.theia,m=t.container.get(t['@theia/vsx-registry/lib/browser/vsx-extensions-model'].VSXExtensionsModel);await m.updateInstalled();const e=m.getExtension('uoohyo.ccstudio-loc-ko');if(!e)throw Error('Installed Korean extension is missing from the model');await e.uninstall();return true;})()`,awaitPromise:true,returnByValue:true});
 assert(!removed.exceptionDetails,JSON.stringify(removed.exceptionDetails));
 await evaluate(`(() => {const t=window.theia;void t.container.get(t['@theia/core/lib/common/command'].CommandRegistry).executeCommand('view.reload');return true;})()`);
 await until(async()=> {const o=await read(observed);return o && !o.version;},'extension removed after reload');
 assert.equal(await evaluate(`window.theia.container.get(window.theia['@theia/core/lib/common/command'].CommandRegistry).getCommand('ccs.buildProjects').label`),'Build Projects');
 await record({step:'uninstall-restores-english',ccsPid:current.ccsPid,extensionRemoved:true});
 await command('ccs.exit');
 await until(async()=> (await read(path.join(storage,'last-run.json')))?.state==='closed','close recovered session');
 await fs.writeFile(path.join(profile,'automatic-verification.json'),JSON.stringify(evidence,null,2));
 console.log('PASSED',JSON.stringify(evidence));
}catch(error){
 console.error('Observed',await read(observed));
 console.error('Status',await read(path.join(storage,'last-run.json')));
 try {
  const target=(await pipe.call('Target.getTargets')).targetInfos.find(t=>t.type==='page'&&t.url.includes('/app.asar/lib/frontend/index.html'));
  if(target) {
   const {sessionId}=await pipe.call('Target.attachToTarget',{targetId:target.targetId,flatten:true});
   console.error('Visible diagnostics',(await pipe.call('Runtime.evaluate',{expression:'document.body.innerText',returnByValue:true},sessionId)).result?.value);
  }
 } catch {}

 for(const f of [path.join(profile,'driver-error.txt'),path.join(storage,'last-run.log')]){
  try{console.error((await fs.readFile(f,'utf8')).slice(-3000));}catch{}
 }
 throw error;
}finally{
 // Request a normal exit only through this isolated profile's test extension.
 await command('ccs.exit').catch(()=>{});
 pipe.close();for(const stream of initial.stdio)stream?.destroy();initial.unref();
}
