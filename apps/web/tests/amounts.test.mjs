import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const source = readFileSync(new URL('../src/lib/amounts.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } });
const exports = {}; vm.runInNewContext(outputText, { exports });
test('one cent arithmetic is exact for common voucher totals', () => {
  assert.equal(exports.cents('0.10') + exports.cents('0.20'), exports.cents('0.30'));
  assert.equal(exports.decimalAmount(exports.cents('999999999999.99')), '999999999999.99');
  assert.equal(exports.decimalAmount(exports.cents('-0.01')), '-0.01');
});
for (const value of ['0.005','NaN','Infinity','1e10','1000000000000','abc']) {
  test('reject invalid or unsupported cent input '+value, () => assert.throws(() => exports.cents(value)));
}
test('local business date uses local calendar fields around midnight', () => {
  const midnight = { getFullYear: () => 2026, getMonth: () => 0, getDate: () => 1, toISOString: () => '2025-12-31T16:30:00.000Z' };
  assert.equal(exports.localDate(midnight), '2026-01-01');
});
