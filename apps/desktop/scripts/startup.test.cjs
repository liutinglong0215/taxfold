const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '../main.cjs'), 'utf8');
function load() {
  const calls = { quits: 0, errors: 0, paths: [] };
  const app = { isPackaged: true, getPath: () => path.join(os.tmpdir(), 'taxfold-startup-test-nonexistent'), setPath: (key,value) => calls.paths.push([key,value]), requestSingleInstanceLock: () => false, quit: () => calls.quits++, on() {} };
  const context = { require(id) {
    if (id === 'electron') return { app, BrowserWindow: {}, ipcMain: { handle() {} }, dialog: { showErrorBox() { calls.errors++; } }, shell: {} };
    if (id === 'electron-updater') throw new Error('missing updater for test');
    if (id === './update-download.cjs') return { downloadUpdate() {} };
    if (id === './update-config.cjs') return require('../update-config.cjs');
    if (id === './renderer-load.cjs') return require('../renderer-load.cjs');
    return require(id);
  }, process: { platform: process.platform, env: { TAXFOLD_USER_DATA_DIR: path.join(os.tmpdir(), 'taxfold-isolated-profile') } }, __dirname: path.join(__dirname,'..'), fetch: async () => ({ ok: true }), setTimeout, clearTimeout };
  vm.runInNewContext(source + '\n;this.subject={setBackend(value){backend=value},waitForBackend,setupAutoUpdater};', context);
  calls.quits = 0;
  return { ...context.subject, calls };
}
test('backend failure returns false and shows one startup error', async () => {
  const subject=load();subject.setBackend({exitCode:1});
  assert.equal(await subject.waitForBackend('http://127.0.0.1:1','synthetic.log'), false);
  assert.equal(subject.calls.quits,1);assert.equal(subject.calls.errors,1);
});
test('healthy backend reports success without quitting', async () => {
  const subject=load();subject.setBackend({exitCode:null});
  assert.equal(await subject.waitForBackend('http://127.0.0.1:1','synthetic.log'), true);
  assert.equal(subject.calls.quits,0);
});
test('missing optional updater does not crash, and test profile is isolated', () => {
  const subject=load();assert.doesNotThrow(() => subject.setupAutoUpdater({}));
  assert.ok(subject.calls.paths.some(([key]) => key==='userData'));
  assert.ok(subject.calls.paths.some(([key]) => key==='sessionData'));
});
