// Real electron-updater downloads synthetic bytes over loopback. Never installs.
const fs=require('node:fs');
const nativeFs=require('original-fs');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');
const {app}=require('electron');
const args=process.argv.slice(2),option=name=>args[args.indexOf(name)+1];
const resources=path.resolve(option('--resources'));
const output=path.resolve(option('--output'));
const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'taxfold-real-updater-'));
app.setPath('userData',path.join(temporary,'electron-profile'));
app.setPath('sessionData',path.join(temporary,'electron-session'));
const archive=path.join(resources,'app.asar');
const {NsisUpdater}=require(path.join(archive,'node_modules/electron-updater/out/NsisUpdater'));
const {ElectronHttpExecutor}=require(path.join(archive,'node_modules/electron-updater/out/electronHttpExecutor'));
const {downloadUpdate}=require(path.join(archive,'update-download.cjs'));
const {configureUpdatePath,feed}=require(path.join(archive,'update-config.cjs'));
const checks=[];
let server;
const deadline=setTimeout(()=>{console.error('Real update acceptance timed out');app.exit(1)},30000);

async function main(){
  console.log('Waiting for isolated Electron session');
  await app.whenReady();
  console.log('Isolated Electron session ready');
  const synthetic=Buffer.from('SYNTHETIC UPDATE DOWNLOAD ONLY - NEVER EXECUTE\n'.repeat(4096));
  const sha512=crypto.createHash('sha512').update(synthetic).digest('base64');
  let transfers=0,corrupt=false;
  server=http.createServer((req,res)=>{
    if(req.url.split('?')[0].endsWith('.yml')){
      res.writeHead(200,{'Content-Type':'text/yaml'});
      res.end(JSON.stringify({version:'1.2.4-beta',files:[{url:'synthetic-update.exe',sha512,size:synthetic.length}],path:'synthetic-update.exe',sha512,releaseDate:new Date().toISOString()}));
    }else if(req.url.split('?')[0]==='/synthetic-update.exe'){
      transfers++;const body=corrupt?Buffer.alloc(synthetic.length,1):synthetic;
      res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Length':body.length});res.end(body);
    }else{res.writeHead(404);res.end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port;
  function updater(label,configResources=resources){
    const profile=path.join(temporary,label);fs.mkdirSync(profile,{recursive:true});
    const adapter={version:'1.2.3-beta',name:'taxfold-desktop',isPackaged:true,appUpdateConfigPath:path.join(configResources,'app-update.yml'),userDataPath:profile,baseCachePath:path.join(profile,'cache'),whenReady:()=>app.whenReady(),onQuit(){throw new Error('Acceptance must not register installation')},quit(){throw new Error('Acceptance must not quit to install')},relaunch(){throw new Error('Acceptance must not relaunch')}};
    const subject=new NsisUpdater(undefined,adapter);subject.logger=null;subject.autoInstallOnAppQuit=false;subject.disableWebInstaller=true;
    subject.httpExecutor=new ElectronHttpExecutor(()=>{});
    const original=subject.setFeedURL.bind(subject);
    subject.setFeedURL=config=>{assert.deepEqual(config,feed);original({provider:'generic',url});};
    return {subject,profile,recovery:configureUpdatePath(subject,configResources,profile)};
  }
  const packagedBytes=fs.readFileSync(path.join(resources,'app-update.yml'));
  const normal=updater('packaged');assert.equal(normal.recovery.recovered,false);
  console.log('Downloading synthetic update using packaged configuration');
  const before=transfers;
  await Promise.all([downloadUpdate(normal.subject,true),downloadUpdate(normal.subject,true)]);
  assert.equal(transfers,before+1);assert.ok(normal.subject.downloadedUpdateHelper.file);
  assert.deepEqual(fs.readFileSync(normal.subject.downloadedUpdateHelper.file),synthetic);
  checks.push('real packaged updater reads bundled app-update.yml and downloads SHA512-verified bytes into its cache');
  await downloadUpdate(normal.subject,true);assert.equal(transfers,before+1);
  checks.push('concurrent clicks and a completed download do not start a second transfer');

  const missing=path.join(temporary,'missing-resources');fs.mkdirSync(missing);
  const recovered=updater('recovered',missing);assert.equal(recovered.recovery.recovered,true);
  console.log('Downloading synthetic update using recovered configuration');
  await downloadUpdate(recovered.subject,true);
  assert.deepEqual(fs.readFileSync(recovered.subject.downloadedUpdateHelper.file),synthetic);
  assert.deepEqual(fs.readdirSync(missing),[]);assert.ok(recovered.recovery.path.startsWith(recovered.profile+path.sep));
  checks.push('missing installed config recovers using writable profile and completes a real download without writing to installation directory');

  const reject=updater('corrupt-download');corrupt=true;
  await assert.rejects(downloadUpdate(reject.subject,true),/checksum|sha512/i);
  assert.equal(reject.subject.downloadedUpdateHelper.file,null);
  checks.push('corrupted transfer is rejected by the real SHA512 verifier and never becomes installable');
  corrupt=false;await downloadUpdate(reject.subject,true);
  assert.deepEqual(fs.readFileSync(reject.subject.downloadedUpdateHelper.file),synthetic);
  checks.push('a rejected transfer can be retried successfully without restarting the application');
  assert.deepEqual(fs.readFileSync(path.join(resources,'app-update.yml')),packagedBytes);
  checks.push('all scenarios leave packaged configuration untouched and never install or restart');
  const digest=file=>crypto.createHash('sha256').update(nativeFs.readFileSync(file)).digest('hex');
  const result={version:JSON.parse(fs.readFileSync(path.join(archive,'package.json'),'utf8')).version,asar_sha256:digest(archive),config_sha256:digest(path.join(resources,'app-update.yml')),passed:checks.length,checks,target:'real electron-updater from final packaged ASAR',data:'synthetic local HTTP server and isolated temporary profiles',limits:'Exercises discovery, download, cache, config recovery and SHA512 verification. Never runs synthetic installer bytes or modifies the installed application.'};
  fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result,null,2));
}
main().catch(error=>{console.error(error.stack);process.exitCode=1}).finally(async()=>{
  clearTimeout(deadline);
  if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
  try{fs.rmSync(temporary,{recursive:true,force:true});}catch(error){console.warn('Temporary Chromium files remain locked until Electron exits:',error.code);}
  app.exit(process.exitCode||0);
});
