// Runs the real packaged application in a new isolated profile. Requires Node.js 22+.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn, spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');
const args = process.argv.slice(2);
const option = name => args[args.indexOf(name) + 1];
const executable = path.resolve(option('--app') || '');
const expectedVersion = args.includes('--version') ? option('--version') : '1.1.0';
const output = path.resolve(option('--output') || 'apps/desktop/release/stable-ui.json');
if (!args.includes('--app') || path.basename(executable).toLowerCase() !== 'taxfold.exe' || !fs.existsSync(executable)) throw new Error('Pass --app <unpacked application>/Taxfold.exe; do not pass the installer.');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'taxfold-stable-ui-'));
const checks = [], screenshots = [], exceptions = [];
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const timeoutAt = Date.now() + 480_000;
let processHandle, socket;
const pending = new Map(); let nextId = 0;
async function until(fn, label, ms = 20000) { const end = Math.min(Date.now() + ms, timeoutAt); while (Date.now() < end) { try { const result = await fn(); if (result) return result; } catch {} await wait(150); } throw new Error('Timed out: '+label); }
function command(method, params = {}) { return new Promise((resolve,reject) => { const id=++nextId; const timer=setTimeout(() => {pending.delete(id);reject(new Error('CDP timeout: '+method));},15000); pending.set(id,{resolve(value){clearTimeout(timer);resolve(value)},reject(error){clearTimeout(timer);reject(error)}}); socket.send(JSON.stringify({id,method,params})); }); }
async function evaluate(expression) { const result=await command('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true}); if(result.exceptionDetails)throw new Error(result.exceptionDetails.text+': '+JSON.stringify(result.exceptionDetails.exception));return result.result.value; }
async function expression(fn, ...values) { return evaluate('('+fn.toString()+')('+values.map(value=>JSON.stringify(value)).join(',')+')'); }
async function click(text) { assert.ok(await expression(text=>{const button=[...document.querySelectorAll('button')].find(item=>item.textContent.trim()===text);if(!button)return false;button.click();return true},text),'Button missing: '+text);await wait(300); }
async function navigate(base, route) { await command('Page.navigate',{url:base+route});await until(()=>evaluate('Boolean(document.querySelector("main h1"))'),'page '+route);await until(()=>expression(()=>!/(加载中|正在加载|Loading\.\.\.)/.test(document.querySelector('main')?.innerText||'')),'data loaded '+route);await wait(500); }
async function snapshot(label) { const state=await expression(()=>({heading:document.querySelector('main h1')?.textContent,viewport:[innerWidth,innerHeight],width:document.documentElement.scrollWidth,dialogs:document.querySelectorAll('[role=dialog]').length}));assert.ok(state.heading,label+' heading');assert.ok(state.width<=state.viewport[0]+1,label+' overflows viewport');const shot=await command('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});const folder=path.join(path.dirname(output),'stable-ui-shots');fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,label+'.png'),Buffer.from(shot.data,'base64'));screenshots.push({label,...state}); }
async function key(key, modifiers = 0) { await command('Input.dispatchKeyEvent',{type:'keyDown',key,modifiers,code:key});await command('Input.dispatchKeyEvent',{type:'keyUp',key,modifiers,code:key});await wait(80); }
async function main() {
  const net=require('node:net');const server=net.createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const port=server.address().port;await new Promise(resolve=>server.close(resolve));
  const env={...process.env,TAXFOLD_USER_DATA_DIR:profile,TAXFOLD_TRIAL_STORES:''};delete env.ELECTRON_RUN_AS_NODE;
  const log=fs.openSync(path.join(profile,'application.log'),'a');
  processHandle=spawn(executable,['--remote-debugging-address=127.0.0.1','--remote-debugging-port='+port],{env,windowsHide:true,stdio:['ignore',log,log]});
  const target=await until(async()=>{const response=await fetch('http://127.0.0.1:'+port+'/json/list');return (await response.json()).find(item=>item.type==='page'&&item.url.startsWith('http://127.0.0.1:'))},'actual desktop window',60000);
  socket=new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject});
  socket.onmessage=event=>{const message=JSON.parse(String(event.data));if(message.id){const item=pending.get(message.id);if(!item)return;pending.delete(message.id);message.error?item.reject(new Error(JSON.stringify(message.error))):item.resolve(message.result)}else if(message.method==='Runtime.exceptionThrown'){exceptions.push(message.params.exceptionDetails.text)}else if(message.method==='Page.javascriptDialogOpening'){command('Page.handleJavaScriptDialog',{accept:true,promptText:'Synthetic UI correction'}).catch(error=>exceptions.push(String(error)))}};
  await command('Runtime.enable');await command('Page.enable');
  const base=new URL(target.url).origin;
  const api=async(route, data, token)=>{const response=await fetch(base+'/api/v1'+route,{method:data===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:data===undefined?undefined:JSON.stringify(data)});if(!response.ok)throw new Error(route+': '+response.status);return response.json()};
  const health=await (await fetch(base+'/health')).json();assert.equal(health.version,expectedVersion);checks.push('actual packaged application starts its own '+expectedVersion+' backend');
  const auth=await api('/auth/register',{email:'desktop-ui@example.com',display_name:'Synthetic desktop acceptance',password:'SyntheticDesktopOnly123!'});
  const demo=await api('/workspaces/demo',{year:2026},auth.access_token);
  await expression((token,ws,version)=>{localStorage.setItem('dl_token',token);localStorage.setItem('dl_workspace',ws);localStorage.setItem('taxfold_seen_version',version);localStorage.setItem('taxfold_lang','zh');sessionStorage.clear()},auth.access_token,demo.id,expectedVersion);

  const routes=['dashboard','datasets','reconciliation','discrepancies','vouchers','ledger','reports','tax','assets','invoices','data','start','about'];
  for(const [width,height] of (args.includes('--layout')?[[800,768],[1024,768],[1280,800],[1440,1000],[1920,1080],[2560,1440]]:[[1024,768],[1280,800],[1440,1000]])) {
    await command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await wait(150);
    async function checkFullWidth(){if(!args.includes('--layout'))return;const state=await expression(()=>{const main=document.querySelector('main'),page=main.querySelector('.page-content');if(!page)throw new Error('Page container missing');const m=main.getBoundingClientRect(),p=page.getBoundingClientRect();return {left:p.left-m.left,width:p.width,available:main.clientWidth,scroll:main.scrollWidth}});assert.ok(Math.abs(state.left)<=1&&Math.abs(state.width-state.available)<=1,'page must fill main width');assert.ok(state.scroll<=state.available+1,'main content overflows');}
    for(const route of routes){await navigate(base,'/'+route);await checkFullWidth();await snapshot(width+'-'+route)}
    if(args.includes('--operations'))for(const tab of ['bank','parties','documents','templates','analysis','archive']){await navigate(base,'/operations?tab='+tab);await checkFullWidth();await snapshot(width+'-operations-'+tab);}
    checks.push('all 13 main pages have no document overflow at viewport '+width+'x'+height);
  }
  await navigate(base,'/dashboard');await click('本年');await wait(500);await snapshot('release-dashboard');
  await navigate(base,'/ledger?start=2026-01-01&end=2026-12-31');await snapshot('release-ledger');
  await navigate(base,'/reports?tab=balance&end=2026-12-31');await snapshot('release-reports');
  await navigate(base,'/reports?tab=periods&start=2026-12-01&end=2026-12-31');await until(()=>evaluate('document.body.innerText.includes("还需人工确认")'),'month-end review');await snapshot('month-end-review');checks.push('month-end review shows automated checks and manual confirmations');
  await navigate(base,'/reconciliation');await click('新建任务');
  await expression(()=>{const select=[...document.querySelectorAll('select')].find(item=>[...item.options].some(option=>option.value==='settlement'));if(!select)throw new Error('Scenario selection missing');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(select,'settlement');select.dispatchEvent(new Event('change',{bubbles:true}))});
  await until(()=>evaluate('document.body.innerText.includes("下载 A 表示例") && document.body.innerText.includes("3 天")'),'scenario preset');await snapshot('scenario-presets');checks.push('settlement scenario applies a three-day window and provides sample downloads');await key('Escape');
  await navigate(base,'/reports?start=2026-01-01&end=2026-12-31');
  await until(()=>evaluate('[...document.querySelectorAll("main table button")].some(item=>item.textContent.trim()==="119500.00")'),'income amount');
  await click('119500.00');await until(()=>evaluate('document.querySelectorAll("[role=dialog]").length===1'),'trace dialog');
  await snapshot('report-trace');
  await key('Tab',1);assert.ok(await evaluate('document.querySelector("[role=dialog]").contains(document.activeElement)'));checks.push('modal keyboard focus stays inside the active dialog');
  await expression(()=>{const button=[...document.querySelectorAll('[role=dialog] button')].find(item=>item.textContent.includes('记-202601'));if(!button)throw new Error('source voucher missing');button.click()});
  await until(()=>evaluate('document.body.innerText.includes("DEMO-202601")'),'original business rows');
  assert.equal(await evaluate('document.querySelectorAll("[role=dialog]").length'),1);await snapshot('source-dialog');checks.push('report amount opens voucher sources without stacked dialogs');
  await key('Escape');await until(()=>evaluate('document.body.innerText.includes("金额追溯")'),'return to report trace');await key('Escape');assert.equal(await evaluate('document.querySelectorAll("[role=dialog]").length'),0);checks.push('Escape returns from sources then closes trace');
  const scratch=await api('/workspaces',{name:'Synthetic UI entry'},auth.access_token);
  await expression(ws=>localStorage.setItem('dl_workspace',ws),scratch.id);await navigate(base,'/vouchers');
  await click('新建凭证');
  await expression(()=>{const dialog=document.querySelector('[role=dialog]');const inputs=dialog.querySelectorAll('tbody input[inputmode=decimal]');for(const [index,value] of [[0,'0.005'],[3,'0.01']]){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(inputs[index],value);inputs[index].dispatchEvent(new Event('input',{bubbles:true}));inputs[index].dispatchEvent(new Event('change',{bubbles:true}))}});
  await until(()=>evaluate('document.querySelector("[role=alert]")?.textContent.includes("两位小数")'),'amount format feedback');
  assert.ok(await expression(()=>[...document.querySelectorAll('[role=dialog] button')].find(item=>item.textContent.trim()==='保存').disabled));checks.push('three-decimal voucher input is blocked with a clear reason');await key('Escape');
  await navigate(base,'/reports?start=2026-04-01&end=2026-03-01');assert.ok(await evaluate('document.body.innerText.includes("结束日期不能早于开始日期")'));checks.push('reversed report date range produces a readable validation message');
  await navigate(base,'/ledger?start=2026-04-01&end=2026-03-01');assert.ok(await evaluate('document.querySelector("[role=alert]")?.textContent.includes("结束日期不能早于开始日期")'));checks.push('reversed ledger date range produces a readable validation message');
  if(args.includes('--operations'))await require('./acceptance-operations-ui.cjs')({api,token:auth.access_token,workspace:scratch.id,base,navigate,click,expression,evaluate,until,snapshot,key,command,checks,profile,ocrFixture:args.includes('--ocr-fixture')?option('--ocr-fixture'):null,pdfFixture:args.includes('--pdf-fixture')?option('--pdf-fixture'):null});
  if(args.includes('--session'))await require('./acceptance-session-ui.cjs')({api,token:auth.access_token,workspace:scratch.id,base,navigate,click,expression,evaluate,until,snapshot,key,command,checks,profile});
  if(args.includes('--layout')){
    await require('./acceptance-layout-ui.cjs')({api,token:auth.access_token,base,navigate,expression,command,snapshot,checks});
    await expression(id=>localStorage.setItem('dl_workspace',id),demo.id);
    checks.push('14 business pages and operation tabs fill the main content width at six viewport sizes without horizontal page overflow');
  }
  await navigate(base,'/dashboard');await click('深色模式');assert.ok(await evaluate('document.documentElement.classList.contains("dark")'));await click('English');
  await command('Page.reload');await until(()=>evaluate('Boolean(document.querySelector("main h1"))'),'reload theme');await wait(200);assert.ok(await evaluate('document.documentElement.classList.contains("dark")'));assert.ok(await evaluate('Boolean([...document.querySelectorAll("button")].find(item=>item.textContent.trim()==="中文"))'));checks.push('theme and language survive a reload');await snapshot('dark-English');
  await click('中文');await click('浅色模式');await navigate(base,'/about');assert.ok(await expression(version=>document.querySelector('main').innerText.includes(version),expectedVersion));assert.equal(!!(await evaluate('document.querySelector("main input[type=checkbox]")?.checked')),expectedVersion.includes('-'));checks.push('build version and update-channel preference match the packaged version');
  assert.deepEqual(exceptions,[]);checks.push('no uncaught JavaScript exceptions during UI acceptance');
  const backend=path.join(path.dirname(executable),'resources/backend/TaxfoldAPI/TaxfoldAPI.exe');
  fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify({version:expectedVersion,backend_sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(backend)).digest('hex'),target:'real packaged application with isolated user profile',data:'synthetic only',passed:checks.length,checks,screenshots},null,2)+'\n');console.log(JSON.stringify({passed:checks.length,rendered_pages:screenshots.length,report:output},null,2));
}
main().catch(error=>{fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify({error:String(error.stack),checks,screenshots,exceptions},null,2));console.error(String(error.stack));process.exitCode=1}).finally(()=>{socket?.close();if(processHandle?.pid)spawnSync('taskkill',['/PID',String(processHandle.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'})});
