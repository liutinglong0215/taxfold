// electron-updater rejects downloadUpdate() until checkForUpdates() has loaded the release metadata.  
async function downloadUpdate(autoUpdater, allowBeta = false) {  
  autoUpdater.setFeedURL({ provider: 'github', owner: 'liutinglong0215', repo: 'taxfold' });
  autoUpdater.allowPrerelease = allowBeta === true;  
  const result = await autoUpdater.checkForUpdates();  
  if (result == null) return { started: false, error: 'already on the latest version' };  
  await autoUpdater.downloadUpdate();  
  return { started: true };  
}  
  
module.exports = { downloadUpdate };  
