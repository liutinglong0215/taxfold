// One check/download per updater, shared by repeated clicks and renderer remounts.
const states = new WeakMap();

function downloadUpdate(autoUpdater, allowBeta = false) {
  const previous = states.get(autoUpdater);
  if (previous) return previous;
  const pending = (async () => {
    autoUpdater.autoDownload = false;
    // A failed differential download falls back to a full download and resets the UI progress.
    // Use one full, verified installer download until differential releases are reliable.
    autoUpdater.disableDifferentialDownload = true;
    autoUpdater.setFeedURL({ provider: 'github', owner: 'liutinglong0215', repo: 'taxfold' });
    autoUpdater.allowPrerelease = allowBeta === true;
    const result = await autoUpdater.checkForUpdates();
    if (result == null || result.isUpdateAvailable === false) {
      return { started: false, error: 'already on the latest version' };
    }
    await (result.downloadPromise || autoUpdater.downloadUpdate());
    return { started: true, ready: true };
  })();
  states.set(autoUpdater, pending);
  pending.then((result) => { if (!result.started) states.delete(autoUpdater); }, () => states.delete(autoUpdater));
  return pending;
}

module.exports = { downloadUpdate };
