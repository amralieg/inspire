import test from 'node:test'; import assert from 'node:assert/strict';
import { spec, BAR_MS } from '../walk1260.mjs';
import { SCREENS } from '../rowwalk.mjs';
test('REQ-1260: the cold preflight bar is 3000 ms at both screens', () => {
  assert.equal(BAR_MS, 3000);
  assert.deepEqual(SCREENS, ['desktop', 'laptop']);
});
test('REQ-1260: the walk needs the ids of a finished run and times the preflight, failing at or over the bar', async () => {
  assert.deepEqual(spec.needs, ['session', 'uc', 'db', 'warehouse', 'result-table']);
  const page = { __g21: { uc: 'u', cold: { ms: 3000, status: 200, body: {} }, repeat: { ms: 10 } } };
  assert.equal((await spec.expect(page, {})).length, 1);
  page.__g21.cold.ms = 2999;
  assert.equal((await spec.expect(page, {})).length, 0);
});
test('REQ-1260: the second cold call uses a different use case so no reply cache helps', async () => {
  const urls = [];
  const mk = () => ({ url: () => 'http://x/#/review/s', request: { get: async (u) => { urls.push(u); return { status: () => 200, json: async () => ({}) }; } } });
  const a = { session: 's', uc: 'u1', uc2: 'u2', db: 'c.s', warehouse: 'w', 'result-table': 'c.s.t' };
  await spec.steps(mk(), a); await spec.steps(mk(), a);
  assert.ok(urls.some((u) => u.includes('use_case_id=u1')) && urls.some((u) => u.includes('use_case_id=u2')));
});
