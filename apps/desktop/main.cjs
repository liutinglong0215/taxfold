const { app, BrowserWindow, dialog, shell } = require('electron');
const { ipcMain } = require('electron');
const { spawn } = require('child_process');
const fs = require('fs');
const net = require('net');
const path = require('path');
const { downloadUpdate } = require('./update-download.cjs');
const { configureUpdatePath } = require('./update-config.cjs');
const { loadRenderer } = require('./renderer-load.cjs');

const BACKEND_START_TIMEOUT_MS = 60000;
// The backend is built with PyInstaller; its name differs per platform.
const BACKEND_EXE = process.platform === 'win32' ? 'TaxfoldAPI.exe' : 'TaxfoldAPI';
const ICON_FILE = process.platform === 'win32' ? 'icon.ico' : 'icon.png';

let backend = null;
let logStream = null;

// Earlier releases were named ReconDesk and kept their data under that name. On the first launch after the
// rename, move that folder so existing users keep their data, login and settings.
const PREVIOUS_APP_NAMES = ['ReconDesk'];

function migrateUserData() {
  const current = app.getPath('userData');
  // Electron creates the profile folder on startup, so look for data inside it rather than the folder itself.
  if (fs.existsSync(path.join(current, 'data'))) return;
  for (const name of PREVIOUS_APP_NAMES) {
    const previous = path.join(path.dirname(current), name);
    if (!fs.existsSync(path.join(previous, 'data'))) continue;
    try {
      // Windows cannot rename a folder onto an existing one; an empty profile folder is safe to discard.
      if (fs.existsSync(current) && fs.readdirSync(current).length === 0) fs.rmSync(current, { recursive: true });
      if (!fs.existsSync(current)) fs.renameSync(previous, current);
      return;
    } catch {}
    // The folder is in use (the old app may still be open); keep using it rather than starting empty.
    app.setPath('userData', previous);
    app.setPath('sessionData', previous);
    return;
  }
}

const profileOverride = process.env.TAXFOLD_USER_DATA_DIR;
if (profileOverride) {
  if (!path.isAbsolute(profileOverride)) throw new Error('TAXFOLD_USER_DATA_DIR must be an absolute path');
  app.setPath('userData', profileOverride);
  app.setPath('sessionData', profileOverride);
} else {
  migrateUserData();
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

// The page saves settings (remembered sign-in, language, dark mode) per origin, and the origin includes the
// port. A fixed port keeps them from one launch to the next; a random one is only a fallback.
const PREFERRED_PORT = 47813;

function canListen(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)));
  });
}

async function getBackendPort() {
  return (await canListen(PREFERRED_PORT)) ? PREFERRED_PORT : getFreePort();
}

async function waitForBackend(url, logPath) {
  const deadline = Date.now() + BACKEND_START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (backend.exitCode !== null) break;
    try {
      const res = await fetch(`${url}/health`);
      if (res.ok) return true;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  dialog.showErrorBox(
    'Taxfold failed to start',
    `The local backend did not become ready. Details:\n${logPath}`,
  );
  app.quit();
  return false;
}

async function createWindow(url) {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 680,
    title: 'Taxfold',
    icon: path.join(__dirname, 'build', ICON_FILE),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs') },
    autoHideMenuBar: true,
  });
  // The web page sets its own <title>; keep the product name in the title bar and taskbar.
  win.on('page-title-updated', (event) => event.preventDefault());

  const isAppUrl = (target) => target.startsWith(`${url}/`);
  win.webContents.on('will-navigate', (event, target) => {
    if (!isAppUrl(target)) event.preventDefault();
  });
  // Export opens the download in a new tab (same-origin popups only). Links to other sites, such as the
  // GitHub release page, open in the system browser instead of a new app window.
  win.webContents.setWindowOpenHandler(({ url: target }) => {
    if (isAppUrl(target)) return { action: 'allow' };
    if (/^https?:\/\//i.test(target)) shell.openExternal(target);
    return { action: 'deny' };
  });

  try {
    await loadRenderer(win, url);
  } catch (error) {
    logStream?.write(`renderer startup failed: ${error.message}\n`);
    dialog.showErrorBox('Taxfold failed to open', 'The local page could not be loaded. Please restart Taxfold.');
    win.destroy();
    app.quit();
    return null;
  }
  setupAutoUpdater(win);
  return win;
}

// In-app updates: the page finds out that a newer release exists (through the backend) and then asks
// the main process to download it. When the download completes the app restarts into the installer.
function setupAutoUpdater(win) {
  if (!app.isPackaged) return;
  let autoUpdater;
  try {
    ({ autoUpdater } = require('electron-updater'));
  } catch (e) {
    logStream?.write(`auto updater unavailable: ${e}\n`);
    return;
  }
  const send = (channel, payload) => {
    if (!win.isDestroyed()) win.webContents.send(channel, payload);
  };
  autoUpdater.logger = null;
  autoUpdater.autoDownload = false;
  autoUpdater.disableDifferentialDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('download-progress', (p) => send('update:progress', { percent: Math.round(p.percent || 0) }));
  let installScheduled = false;
  autoUpdater.on('update-downloaded', () => {
    if (installScheduled) return;
    installScheduled = true;
    send('update:progress', { percent: 100, ready: true });
    // Give the page a moment to show the message, then quit into the installer.
    setTimeout(() => autoUpdater.quitAndInstall(true, true), 800);
  });
  autoUpdater.on('error', (e) => send('update:progress', { error: String(e && e.message ? e.message : e) }));
  ipcMain.handle('update:download', async (_event, opts) => {
    try {
      configureUpdatePath(autoUpdater, process.resourcesPath, app.getPath('userData'));
      return await downloadUpdate(autoUpdater, Boolean(opts && opts.beta));
    } catch (e) {
      return { started: false, error: String(e && e.message ? e.message : e) };
    }
  });
}

async function startBackend() {
  const dataDir = path.join(app.getPath('userData'), 'data');
  const backendExe = app.isPackaged
    ? path.join(process.resourcesPath, 'backend', 'TaxfoldAPI', BACKEND_EXE)
    : path.join(__dirname, 'backend-dist', 'TaxfoldAPI', BACKEND_EXE);
  const webDist = app.isPackaged
    ? path.join(process.resourcesPath, 'web-dist')
    : path.join(__dirname, '..', 'web', 'dist');
  const port = await getBackendPort();

  fs.mkdirSync(path.dirname(logStream.path), { recursive: true });

  backend = spawn(backendExe, ['--port', String(port)], {
    env: {
      ...process.env,
      APP_VERSION: app.getVersion(),
      TAXFOLD_DATA_DIR: dataDir,
      TAXFOLD_STATIC_DIR: webDist,
    },
    windowsHide: true,
  });
  backend.stdout.pipe(logStream, { end: false });
  backend.stderr.pipe(logStream, { end: false });
  backend.on('error', (err) => logStream.write(`spawn error: ${err.message}\n`));

  const url = `http://127.0.0.1:${port}`;
  if (!(await waitForBackend(url, logStream.path))) return null;
  return url;
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  app.whenReady().then(async () => {
    const logsDir = path.join(app.getPath('userData'), 'logs');
    fs.mkdirSync(logsDir, { recursive: true });
    logStream = fs.createWriteStream(path.join(logsDir, 'backend.log'), { flags: 'a' });

    const url = await startBackend();
    if (!url) return;
    await createWindow(url);

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow(url);
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('will-quit', () => {
  backend?.kill();
});
