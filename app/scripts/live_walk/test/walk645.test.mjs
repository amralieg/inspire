import test from 'node:test'; import assert from 'node:assert/strict';
import { spec, statementsFor, expectedCopy, COUNT } from '../walk645.mjs';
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
test('REQ-645 walk: opens Advanced through its own summary only, never a nested summary (strict-mode violation on the served build)', async () => {
  const clicked = [];
  const loc = (sel) => ({
    count: async () => 1, first: () => loc(sel), evaluate: async (fn) => (typeof fn === 'function' && /open/.test(String(fn)) ? false : null),
    locator: (inner) => ({ click: async () => { clicked.push(inner); if (inner === 'summary') throw new Error('strict mode violation: resolved to 2 elements'); }, first: () => ({ click: async () => clicked.push(`${inner}.first`) }) }),
    getByRole: () => loc(sel), innerText: async () => '', waitFor: async () => {},
  });
  const page = { context: () => ({ grantPermissions: async () => {} }), evaluate: async () => 'raised', waitForTimeout: async () => {}, getByRole: () => loc('dialog'), locator: (s) => loc(s) };
  await spec.steps(page, { 'app-sp': 'sp', schema: 'c.s' }).catch(() => {});
  assert.ok(clicked.length > 0 && !clicked.includes('summary'), `clicked ${JSON.stringify(clicked)}`);
});
