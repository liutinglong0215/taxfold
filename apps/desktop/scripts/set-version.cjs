const fs = require('node:fs');
const path = require('node:path');

const version = process.argv[2];
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version || '')) {
  throw new Error('Usage: node scripts/set-version.cjs <semver>');
}
const root = path.resolve(__dirname, '../../..');
for (const app of ['desktop', 'web']) {
  for (const name of ['package.json', 'package-lock.json']) {
    const file = path.join(root, 'apps', app, name);
    const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
    pkg.version = version;
    if (app === 'desktop' && name === 'package.json') {
      pkg.build.publish.channel = version.includes('-') ? version.split('-')[1].split('.')[0] : 'latest';
    }
    if (pkg.packages?.['']) pkg.packages[''].version = version;
    fs.writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n');
  }
}
const config = path.join(root, 'apps/api/app/core/config.py');
if (fs.existsSync(config)) {
  const source = fs.readFileSync(config, 'utf8');
  if (!/APP_VERSION: str = "[^"]+"/.test(source)) throw new Error('Backend version field not found');
  fs.writeFileSync(config, source.replace(/APP_VERSION: str = "[^"]+"/, `APP_VERSION: str = "${version}"`));
}
console.log(`Application version: ${version}`);
