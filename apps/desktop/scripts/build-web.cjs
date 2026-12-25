const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const desktopDir = path.resolve(__dirname, '..');
const webDir = path.resolve(desktopDir, '..', 'web');
const { version } = JSON.parse(fs.readFileSync(path.join(desktopDir, 'package.json'), 'utf8'));

// The desktop app is served by the backend itself, so the frontend must call the API on the same origin.
const result = spawnSync('npm', ['run', 'build'], {
  cwd: webDir,
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, VITE_API_URL: '/api/v1', VITE_APP_VERSION: version },
});

if (result.error) console.error(result.error);
process.exit(result.status ?? 1);
