// electron-updater rejects downloadUpdate() until checkForUpdates() has loaded the release metadata.  
async function downloadUpdate(autoUpdater) {  
  autoUpdater.setFeedURL({ provider: 'github', owner: 'liutinglong0215', repo: 'taxfold' });  
  const result = await autoUpdater.checkForUpdates();  
  if (result == null) return { started: false, error: 'already on the latest version' };  
  await autoUpdater.downloadUpdate();  
  return { started: true };  
}  
  
module.exports = { downloadUpdate };  
