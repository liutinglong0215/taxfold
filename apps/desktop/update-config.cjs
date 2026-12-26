const fs = require('node:fs');
const path = require('node:path');

const feed = { provider: 'github', owner: 'liutinglong0215', repo: 'taxfold' };
const cacheName = 'taxfold-desktop-updater';

// JSON is valid YAML. Keep a deterministic, minimal config even for --dir builds,
// where electron-builder does not run its NSIS update-config generation.
function writeUpdateConfig(file, channel) {
  const config = { ...feed, ...(channel ? { channel } : {}), updaterCacheDirName: cacheName };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(config, null, 2) + '\n');
  return file;
}

function configureUpdatePath(updater, resourcesPath, userDataPath) {
  const packaged = path.join(resourcesPath, 'app-update.yml');
  try {
    fs.accessSync(packaged, fs.constants.R_OK);
    return { path: packaged, recovered: false };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  // Never write into the installation directory, which can require elevation.
  const fallback = writeUpdateConfig(path.join(userDataPath, 'updater', 'app-update.yml'));
  updater.updateConfigPath = fallback;
  return { path: fallback, recovered: true };
}

module.exports = { feed, cacheName, writeUpdateConfig, configureUpdatePath };
