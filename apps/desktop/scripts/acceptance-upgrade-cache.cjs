// Invoke with Electron: electron scripts/acceptance-upgrade-cache.cjs --output <report.json>
// Uses a synthetic local HTTP server and an isolated temporary profile.
const { app, BrowserWindow } = require('electron');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { loadRenderer } = require('../renderer-load.cjs');

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'taxfold-cache-acceptance-'));
app.setPath('userData', profile);
app.setPath('sessionData', profile);
const outputIndex = process.argv.indexOf('--output');
const output = outputIndex < 0 ? null : path.resolve(process.argv[outputIndex + 1]);
let server, win;
app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  let version = '1.1.0-beta.1';
  const requests = [];
  server = http.createServer((req, res) => {
    requests.push({ path: req.url, version });
    res.setHeader('Cache-Control', 'public, max-age=86400');
    if (req.url === '/assets/app.js') {
      res.setHeader('Content-Type', 'application/javascript');
      res.end(`document.getElementById('version').textContent=${JSON.stringify(version)}`);
    } else {
      res.setHeader('Content-Type', 'text/html');
      res.end('<!doctype html><p id="version"></p><script src="/assets/app.js"></script>');
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const create = () => new BrowserWindow({ show: false, webPreferences: { contextIsolation: true, nodeIntegration: false } });
  win = create();
  await win.loadURL(origin + '/about');
  assert.equal(await win.webContents.executeJavaScript('document.getElementById("version").textContent'), version);
  await win.webContents.executeJavaScript('localStorage.setItem("synthetic_login", "keep");localStorage.setItem("taxfold_theme", "dark");document.cookie="synthetic_preference=keep; path=/"');
  // Simulate installing new page resources while retaining the old origin and profile cache.
  version = '1.1.0';
  win.destroy();
  win = create();
  await win.loadURL(origin + '/about');
  const beforeFix = await win.webContents.executeJavaScript('document.getElementById("version").textContent');
  const beforeRequestCount = requests.length;
  win.destroy();
  win = create();
  await loadRenderer(win, origin + '/about');
  const state = await win.webContents.executeJavaScript('({version:document.getElementById("version").textContent,login:localStorage.getItem("synthetic_login"),theme:localStorage.getItem("taxfold_theme"),cookies:document.cookie})');
  assert.equal(state.version, version);
  assert.equal(state.login, 'keep');
  assert.equal(state.theme, 'dark');
  assert.ok(state.cookies.includes('synthetic_preference=keep'));
  assert.ok(requests.length > beforeRequestCount);
  assert.ok(requests.slice(beforeRequestCount).some(request => request.path === '/assets/app.js' && request.version === version));
  const result = { passed: 4, input: 'synthetic cached Beta page, same HTTP origin and profile, stable resources replace Beta', beforeFix, afterFix: state.version,
    checks: ['latest HTML and script loaded after HTTP cache refresh', 'synthetic login localStorage retained', 'theme localStorage retained', 'cookies retained'],
    limitations: 'isolated Electron cache acceptance, not a full NSIS installation test' };
  if (output) { fs.mkdirSync(path.dirname(output), { recursive: true }); fs.writeFileSync(output, JSON.stringify(result, null, 2) + '\n'); }
  console.log(JSON.stringify(result, null, 2));
}).catch(error => { console.error(error.stack); process.exitCode = 1; }).finally(() => {
  win?.destroy(); server?.close(); app.exit(process.exitCode || 0);
});
