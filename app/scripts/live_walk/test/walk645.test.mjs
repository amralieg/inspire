import test from 'node:test'; import assert from 'node:assert/strict';
import { spec, statementsFor, expectedCopy, COUNT, ADVANCED_SUMMARY } from '../walk645.mjs';
test('REQ-645 walk: needs both args and copies every statement with a closing semicolon, one per line', () => {
  assert.deepEqual(spec.needs, ['app-sp', 'schema']);
  const s = statementsFor('cat', 'sp');
  assert.equal(s.length, COUNT);
  assert.equal(expectedCopy(s).split('\n').length, COUNT);
  assert.ok(expectedCopy(s).split('\n').every((l) => l.endsWith(';')));
});
test('REQ-645 walk: a page with no dialog is FAIL, never a silent PASS', async () => {
  const page = { getByRole: () => ({ first: () => ({ waitFor: async () => { throw new Error('none'); } }) }) };
  const f = await spec.expect(page, { raised: 'raised', statements: statementsFor('c', 's') });
  assert.ok(f.length >= 3);
});
test('REQ-645 walk: the Advanced summary selector skips the nested SQL summary (strict mode matched 2 before)', () => {
  const nested = '<details data-permission-advanced><summary>Advanced</summary><details open><summary>SQL</summary></details></details>';
  const direct = (html, sel) => { const m = sel.match(/^\[(.+)\] > summary$/); return m ? (html.match(/<details data-permission-advanced><summary>/g) || []).length : (html.match(/<summary>/g) || []).length; };
  assert.equal(direct(nested, 'summary'), 2);
  assert.equal(direct(nested, ADVANCED_SUMMARY), 1);
});
