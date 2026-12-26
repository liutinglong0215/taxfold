const assert = require('node:assert/strict');
const { test } = require('node:test');
const { loadRenderer } = require('../renderer-load.cjs');

test('waits for HTTP cache removal before loading the new renderer', async () => {
  const calls = [];
  let complete;
  const pending = new Promise(resolve => { complete = resolve; });
  const win = {
    webContents: { session: {
      async clearCache() { calls.push('clearCache'); await pending; },
      clearStorageData() { assert.fail('Login and settings storage must stay intact'); },
    } },
    async loadURL(url, options) { calls.push('loadURL'); assert.equal(url, 'http://127.0.0.1:47813'); assert.match(options.extraHeaders, /Cache-Control: no-cache/); },
  };
  const loading = loadRenderer(win, 'http://127.0.0.1:47813');
  assert.deepEqual(calls, ['clearCache']);
  complete(); await loading;
  assert.deepEqual(calls, ['clearCache', 'loadURL']);
});

test('does not load a stale page when cache refresh fails', async () => {
  const win = { webContents: { session: { async clearCache() { throw new Error('cache unavailable'); } } }, loadURL() { assert.fail('Should not load stale content'); } };
  await assert.rejects(loadRenderer(win, 'http://127.0.0.1:47813'), /cache unavailable/);
});
