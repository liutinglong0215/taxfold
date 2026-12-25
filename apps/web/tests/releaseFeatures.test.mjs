import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../src/app/releaseFeatures.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source.replaceAll('import.meta.env', '__vite_env__'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
});
function load(version) {
  const exports = {};
  vm.runInNewContext(outputText, { exports, __vite_env__: { VITE_APP_VERSION: version }, require: () => ({ currentVersion: '1.1.0-beta.1' }) });
  return exports;
}
test('the first stable release keeps the core workflow', () => assert.equal(load('1.0.0').enhancedWorkflowEnabled, false));
test('the Beta release enables guided setup and batch financial exports', () => assert.equal(load('1.1.0-beta.1').enhancedWorkflowEnabled, true));
test('enhanced workflows remain available after promotion to a stable release', () => assert.equal(load('1.1.0').enhancedWorkflowEnabled, true));
test('unknown versions do not expose enhanced workflows', () => assert.equal(load('unknown').enhancedWorkflowEnabled, false));
