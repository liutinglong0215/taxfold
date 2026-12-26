// Run from apps/desktop after publishing, with the dependencies installed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { GitHubProvider } = require('electron-updater/out/providers/GitHubProvider');
const { HttpError } = require('builder-util-runtime');
const semver = require('semver');

async function main() {
  const manifest = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../../docs/releases/1.1.0-artifacts.json'), 'utf8'));
  const requested = [];
  const executor = {
    async request(options) {
      const origin = `${options.protocol || 'https:'}//${options.hostname || options.host}${options.port ? ':' + options.port : ''}`;
      const url = new URL(options.path || '/', origin);
      requested.push(url.href);
      const response = await fetch(url, { headers: options.headers, signal: AbortSignal.timeout(60000) });
      if (!response.ok) throw new HttpError(response.status, response.statusText);
      return response.text();
    },
  };
  const checks = [];
  for (const [current, beta] of [['1.0.0', false], ['1.0.0', true], ['1.1.0-beta.1', false], ['1.1.0-beta.1', true]]) {
    const provider = new GitHubProvider(
      { provider: 'github', owner: 'liutinglong0215', repo: 'taxfold' },
      { allowPrerelease: beta, currentVersion: new semver.SemVer(current), fullChangelog: false },
      { platform: 'win32', executor, isUseMultipleRangeRequest: false },
    );
    const latest = await provider.getLatestVersion();
    assert.equal(latest.version, '1.1.0');
    assert.equal(latest.tag, 'v1.1.0');
    assert.ok(semver.gt(latest.version, current));
    const installer = provider.resolveFiles(latest).find(file => file.url.pathname.endsWith('.exe'));
    assert.ok(installer);
    assert.equal(installer.url.href, 'https://github.com/liutinglong0215/taxfold/releases/download/v1.1.0/Taxfold-Setup-1.1.0.exe');
    const response = await fetch(installer.url, { method: 'HEAD', signal: AbortSignal.timeout(60000) });
    assert.ok(response.ok, `Installer HTTP ${response.status}`);
    assert.equal(Number(response.headers.get('content-length')), manifest.bytes);
    checks.push({ current, beta, latest: latest.version, installer: installer.url.href });
  }
  const result = { passed: checks.length, checks, requested, limits: 'Checks release discovery and metadata, without installing or restarting the user application.' };
  const outputIndex = process.argv.indexOf('--output');
  if (outputIndex !== -1) fs.writeFileSync(path.resolve(process.argv[outputIndex + 1]), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result, null, 2));
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
