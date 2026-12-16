import test from 'node:test'; import assert from 'node:assert/strict';
import { made, leftovers, KINDS } from '../lifecycleLeftovers.mjs';
const empty = () => Object.fromEntries(KINDS.map((k) => [k, []]));
const base = { ...empty(), apps: ['inspire-main'], jobs: ['j0'] };
const after = { ...base, apps: ['inspire-main', 'gen-app'], jobs: ['j0', 'gen-job'], dashboards: ['gen-dash'] };

test('made lists only what the install added', () => {
  assert.deepEqual(made(base, after).apps, ['gen-app']);
  assert.deepEqual(made(base, after).jobs, ['gen-job']);
  assert.deepEqual(made(base, after).dashboards, ['gen-dash']);
});
test('a clean listing passes', () => assert.deepEqual(leftovers(made(base, after), base), []));
test('a planted leftover fails, named by kind', () => {
  const dirty = { ...base, genie_spaces: [], dashboards: ['gen-dash'] };
  assert.deepEqual(leftovers(made(base, after), dirty), ['dashboards: gen-dash']);
});
test('an unreadable kind fails (nothing is assumed gone)', () => {
  assert.deepEqual(leftovers(made(base, after), { ...base, alerts: null }), ['alerts: not readable after uninstall']);
});
test('the pre-existing Inspire App is never counted as made', () => assert.deepEqual(made(base, after).apps.includes('inspire-main'), false));
