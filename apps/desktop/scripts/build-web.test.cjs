const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, 'build-web.cjs'), 'utf8');

for (const { name, result, expected } of [
  { name: 'successful build', result: { status: 0 }, expected: 0 },
  { name: 'failed build', result: { status: 2 }, expected: 2 },
  { name: 'spawn failure', result: { status: null, error: new Error('spawn failed') }, expected: 1 },
  { name: 'terminated build', result: { status: null, signal: 'SIGTERM' }, expected: 1 },
]) {
  test(name, () => {
    let exitCode;
    vm.runInNewContext(script, {
      __dirname,
      console: { error() {} },
      process: {
        platform: process.platform,
        env: { VITE_API_URL: 'http://localhost:8000/api/v1' },
        exit(code) { exitCode = code; },
      },
      require(id) {
        if (id === 'child_process') return {
          spawnSync(_command, _args, options) {
            assert.equal(options.env.VITE_API_URL, '/api/v1');
            return result;
          },
        };
        return require(id);
      },
    });
    assert.equal(exitCode, expected);
  });
}
