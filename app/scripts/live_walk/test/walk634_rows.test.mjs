import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { ROWS } from '../walk634.mjs'; import { SCREENS } from '../rowwalk.mjs';
const src = readFileSync(new URL('../walk634.mjs', import.meta.url), 'utf8');
test('REQ-1441: walk634 covers R03-R06 (dashboard datasets, dashboard page, Genie space, alert)', () => {
  assert.deepEqual(Object.keys(ROWS), ['R03', 'R04', 'R05', 'R06']);
  assert.deepEqual(Object.values(ROWS), ['dash', 'dash', 'genie', 'alert']);
});
test('REQ-1441: each row is wired to its check and every row runs at both viewports', () => {
  for (const f of ['dashFailures(page, a)', 'genieFailures(page, a)', 'alertFailures(a)']) assert.ok(src.includes(f), f);
  assert.deepEqual(SCREENS, ['desktop', 'laptop']);
  assert.ok(/main\(spec, import\.meta\.url\)/.test(src));
});
