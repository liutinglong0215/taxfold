import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { test } from 'node:test';
import { harness } from './session-harness.mjs';

function loadApi(env, fetch) {
  return harness({fetch}).load('lib/api.ts',env);
}

for (const { name, env, expected } of [
  { name: 'production without VITE_API_URL', env: { DEV: false }, expected: '/api/v1/auth/login' },
  { name: 'production with an empty VITE_API_URL', env: { DEV: false, VITE_API_URL: '' }, expected: '/api/v1/auth/login' },
  { name: 'development default', env: { DEV: true }, expected: 'http://localhost:8000/api/v1/auth/login' },
  { name: 'desktop build override', env: { DEV: false, VITE_API_URL: '/api/v1' }, expected: '/api/v1/auth/login' },
  { name: 'custom API deployment', env: { DEV: false, VITE_API_URL: 'https://api.example.test/api/v1' }, expected: 'https://api.example.test/api/v1/auth/login' },
]) {
  test(`login URL: ${name}`, async () => {
    let called = false;
    const api = loadApi(env, async (url, options) => {
      called = true;
      assert.equal(url, expected);
      assert.equal(options.method, 'POST');
      assert.deepEqual(JSON.parse(options.body), { email: 'test@example.test', password: 'test-password' });
      return { ok: true, status: 200, json: async () => ({ access_token: 'test-token' }) };
    });
    assert.equal((await api.auth.login('test@example.test', 'test-password')).access_token, 'test-token');
    assert.ok(called);
  });
}

test('production login reaches the serving origin on a dynamically assigned port', async (t) => {
  const server = createServer((req, res) => {
    if (req.method !== 'POST' || req.url !== '/api/v1/auth/login') {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Invalid credentials' }));
  });
  t.after(() => new Promise(resolve => server.close(resolve)));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  const api = loadApi({ DEV: false }, (url, options) => fetch(new URL(url, origin), options));
  await assert.rejects(api.auth.login('test@example.test', 'test-password'), error => {
    assert.ok(error instanceof api.ApiError);
    assert.equal(error.message, 'Invalid credentials');
    return true;
  });
});
