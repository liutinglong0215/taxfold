// Clear only Chromium's HTTP cache. Keep cookies, localStorage and the business data directory.
async function loadRenderer(win, url) {
  await win.webContents.session.clearCache();
  await win.loadURL(url, { extraHeaders: 'Cache-Control: no-cache\nPragma: no-cache\n' });
}

module.exports = { loadRenderer };
