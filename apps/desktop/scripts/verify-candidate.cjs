// Verify installer contents against the exact directory exercised by acceptance.
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const asar=require('@electron/asar');
const yaml=require('js-yaml');
const args=process.argv.slice(2),option=name=>args[args.indexOf(name)+1];
const root=path.resolve(__dirname,'../../..');
const folder=path.resolve(option('--directory'));
const output=path.resolve(option('--output'));
const archiver=path.resolve(option('--archiver'));
const version=JSON.parse(fs.readFileSync(path.join(root,'apps/desktop/package.json'),'utf8')).version;
const installer=path.join(folder,`Taxfold-Setup-${version}.exe`);
const hash=(file,algorithm='sha256',encoding='hex')=>crypto.createHash(algorithm).update(fs.readFileSync(file)).digest(encoding);
const unpacked=path.join(folder,'win-unpacked');
const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'taxfold-installer-check-'));
try{
  const extraction=spawnSync(archiver,['x','-y','-o'+temporary,installer,'resources/app.asar','resources/app-update.yml','resources/web-dist/*','resources/backend/TaxfoldAPI/TaxfoldAPI.exe'],{windowsHide:true,encoding:'utf8'});
  assert.equal(extraction.status,0,extraction.stdout+'\n'+extraction.stderr);
  const checks=[];
  const archive=path.join(temporary,'resources/app.asar');
  assert.equal(hash(archive),hash(path.join(unpacked,'resources/app.asar')));
  assert.equal(JSON.parse(asar.extractFile(archive,'package.json')).version,version);
  for(const name of ['main.cjs','preload.cjs','renderer-load.cjs','update-download.cjs','update-config.cjs'])assert.deepEqual(asar.extractFile(archive,name),fs.readFileSync(path.join(root,'apps/desktop',name)));
  checks.push('installer ASAR matches the accepted app, version and current desktop source');
  const configFile=path.join(temporary,'resources/app-update.yml');
  assert.equal(hash(configFile),hash(path.join(unpacked,'resources/app-update.yml')));
  const config=yaml.load(fs.readFileSync(configFile,'utf8'));
  assert.equal(config.provider,'github');assert.equal(config.owner,'liutinglong0215');assert.equal(config.repo,'taxfold');
  assert.equal(config.channel,version.includes('-')?'beta':'latest');
  assert.equal(config.updaterCacheDirName,'taxfold-desktop-updater');
  const updateReport=JSON.parse(fs.readFileSync(path.join(root,`docs/verification/${version}-update-download.json`),'utf8'));
  assert.equal(updateReport.version,version);assert.equal(updateReport.passed,6);
  assert.equal(updateReport.asar_sha256,hash(archive));assert.equal(updateReport.config_sha256,hash(configFile));
  checks.push('installer includes usable app-update.yml with the expected repository, channel and updater cache');
  const backendRelative='resources/backend/TaxfoldAPI/TaxfoldAPI.exe';
  const backendHash=hash(path.join(temporary,backendRelative));assert.equal(backendHash,hash(path.join(unpacked,backendRelative)));assert.equal(backendHash,hash(path.join(root,'apps/desktop/backend-dist/TaxfoldAPI/TaxfoldAPI.exe')));
  for(const name of ['accounting-oracle','packaged-workflow','upgrade'])assert.equal(JSON.parse(fs.readFileSync(path.join(root,`docs/verification/${version}-${name}.json`),'utf8')).backend_sha256,backendHash);
  assert.equal(JSON.parse(fs.readFileSync(path.join(folder,'desktop-ui.json'),'utf8')).backend_sha256,backendHash);
  checks.push('installer backend matches source build and all binary acceptance reports');
  function files(directory,prefix=''){return fs.readdirSync(directory,{withFileTypes:true}).flatMap(item=>item.isDirectory()?files(path.join(directory,item.name),prefix+item.name+'/'):[prefix+item.name]).sort()}
  const web=path.join(root,'apps/web/dist');
  const resources=files(web);
  assert.deepEqual(files(path.join(temporary,'resources/web-dist')),resources);
  for(const name of resources){const expected=hash(path.join(web,name));assert.equal(hash(path.join(unpacked,'resources/web-dist',name)),expected);assert.equal(hash(path.join(temporary,'resources/web-dist',name)),expected)}
  checks.push('every installed web resource matches the final build and accepted unpacked directory');
  const update=fs.readFileSync(path.join(folder,'beta.yml'),'utf8');
  assert.equal(/^version: (.+)$/m.exec(update)[1].trim(),version);
  assert.equal(/^sha512: (.+)$/m.exec(update)[1].trim(),hash(installer,'sha512','base64'));
  assert.equal(Number(/^\s+size: (\d+)$/m.exec(update)[1]),fs.statSync(installer).size);
  checks.push('Beta update metadata matches installer version, exact size and SHA512');
  fs.writeFileSync(installer+'.sha256',hash(installer)+'  '+path.basename(installer)+'\n');
  const result={version,status:'local candidate; not published to Releases',platform:'Windows x64',file:path.basename(installer),bytes:fs.statSync(installer).size,sha256:hash(installer),sha512:hash(installer,'sha512','base64'),backend_sha256:backendHash,passed:checks.length,checks,web_files:resources.map(name=>({name,sha256:hash(path.join(web,name))})),assets:fs.readdirSync(folder).filter(name=>/\.(exe|blockmap|sha256)$/.test(name)||name==='beta.yml').map(name=>({name,bytes:fs.statSync(path.join(folder,name)).size,sha256:hash(path.join(folder,name))}))};
  fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({passed:checks.length,version,bytes:result.bytes,report:output}));
}finally{
  assert.ok(temporary.startsWith(path.join(os.tmpdir(),'taxfold-installer-check-')));
  fs.rmSync(temporary,{recursive:true,force:true});
}
