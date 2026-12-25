import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/app/updatePrefs.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source.replaceAll('import.meta.env', '__vite_env__'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});
function load(version, saved = null, blocked = false) {
  const exports = {};
  vm.runInNewContext(outputText, {
    exports, __vite_env__: { VITE_APP_VERSION: version },
    localStorage: {
      getItem() { if (blocked) throw new Error('blocked'); return saved; },
      setItem(_key, value) { if (blocked) throw new Error('blocked'); saved = value; },
    },
  });
  return exports;
}
test('stable builds only offer stable updates by default', () => {
  assert.equal(load('1.0.0').betaUpdatesEnabled(), false);
});
test('Beta builds subscribe to Beta updates by default', () => {
  assert.equal(load('1.1.0-beta.1').betaUpdatesEnabled(), true);
});
test('an explicit opt-out survives reopening a Beta build', () => {
  const prefs = load('1.1.0-beta.1');
  prefs.setBetaUpdatesEnabled(false);
  assert.equal(prefs.betaUpdatesEnabled(), false);
  assert.equal(load('1.1.0-beta.1', '0').betaUpdatesEnabled(), false);
});
test('an explicit opt-in survives reopening a stable build', () => {
  const prefs = load('1.0.0');
  prefs.setBetaUpdatesEnabled(true);
  assert.equal(prefs.betaUpdatesEnabled(), true);
  assert.equal(load('1.0.0', '1').betaUpdatesEnabled(), true);
});
test('blocked storage preserves the build default', () => {
  assert.equal(load('1.0.0', null, true).betaUpdatesEnabled(), false);
  assert.equal(load('1.1.0-beta.1', null, true).betaUpdatesEnabled(), true);
});
