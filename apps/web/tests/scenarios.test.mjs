import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const source = readFileSync(new URL('../src/features/reconciliation/scenarios.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
const exports = {}; vm.runInNewContext(outputText, { exports });
const rows = csv => csv.trim().split('\n').slice(1).map(line => line.split(','));
test('order sample preserves the fee difference and refund for review', () => {
  const sample = exports.scenarios.find(item => item.id === 'orders');
  const a = rows(sample.sampleA), b = rows(sample.sampleB);
  assert.equal(Number(a[1][2]) - Number(b[1][2]), 2);
  assert.equal(a[2][2], '-50.00');
  assert.equal(exports.scenarioRules(sample).amount_tolerance, '0.00');
  assert.equal(exports.scenarioRules(sample).offset_matching, false);
});
test('settlement sample balances multiple rows across the month boundary', () => {
  const sample = exports.scenarios.find(item => item.id === 'settlement');
  assert.equal(rows(sample.sampleA).reduce((sum, row) => sum + Number(row[2]), 0), Number(rows(sample.sampleB)[0][2]));
  assert.equal(exports.scenarioRules(sample).split_matching, true);
  assert.equal(rows(sample.sampleA)[0][1], '2026-03-31');
  assert.equal(rows(sample.sampleB)[0][1], '2026-04-01');
});
test('receivable sample retains the common reference for instalments', () => {
  const sample = exports.scenarios.find(item => item.id === 'invoices');
  const a = rows(sample.sampleA), b = rows(sample.sampleB);
  assert.ok(b.every(row => row[0] === a[0][0]));
  assert.equal(b.reduce((sum, row) => sum + Number(row[2]), 0), Number(a[0][2]));
  assert.equal(exports.scenarioRules(sample).fuzzy_candidates, false);
});


test('published CSV fixtures and rule contracts match the in-app downloads', () => {
  const folder = new URL('../../../samples/reconciliation/', import.meta.url);
  const contract = JSON.parse(readFileSync(new URL('cases.json', folder), 'utf8'));
  for (const sample of exports.scenarios) {
    const record = contract.cases.find(item => item.id === sample.id);
    assert.ok(record);
    assert.equal(readFileSync(new URL(record.input_a, folder), 'utf8'), sample.sampleA);
    assert.equal(readFileSync(new URL(record.input_b, folder), 'utf8'), sample.sampleB);
    assert.deepEqual(record.rules, JSON.parse(JSON.stringify(exports.scenarioRules(sample))));
  }
});
