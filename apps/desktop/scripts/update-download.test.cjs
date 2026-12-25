const test = require('node:test');
const assert = require('node:assert/strict');
const { downloadUpdate } = require('../update-download.cjs');

function fake(check = {}) {
  return {
    checks: 0, downloads: 0, autoDownload: true,
    setFeedURL() {},
    async checkForUpdates() { this.checks++; return check; },
    async downloadUpdate() { this.downloads++; await new Promise(resolve => setTimeout(resolve, 5)); },
  };
}

test('concurrent requests and a second click share a single completed download', async () => {
  const updater = fake({ isUpdateAvailable: true });
  await Promise.all([downloadUpdate(updater, true), downloadUpdate(updater, true)]);
  await downloadUpdate(updater, true);
  assert.equal(updater.checks, 1);
  assert.equal(updater.downloads, 1);
  assert.equal(updater.autoDownload, false);
  assert.equal(updater.disableDifferentialDownload, true);
});

test('a check that already started downloading is awaited without starting another transfer', async () => {
  const updater = fake({ isUpdateAvailable: true, downloadPromise: Promise.resolve(['cached.exe']) });
  assert.equal((await downloadUpdate(updater)).ready, true);
  assert.equal(updater.downloads, 0);
});

test('no update never downloads, and a later check can retry', async () => {
  const updater = fake({ isUpdateAvailable: false });
  assert.equal((await downloadUpdate(updater)).started, false);
  await downloadUpdate(updater);
  assert.equal(updater.downloads, 0);
  assert.equal(updater.checks, 2);
});

test('a failed transfer can be retried', async () => {
  const updater = fake({ isUpdateAvailable: true });
  updater.downloadUpdate = async function () { if (++this.downloads === 1) throw new Error('connection lost'); };
  await assert.rejects(downloadUpdate(updater), /connection lost/);
  assert.equal((await downloadUpdate(updater)).ready, true);
  assert.equal(updater.downloads, 2);
});
