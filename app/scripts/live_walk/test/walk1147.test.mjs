import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite, expectOn } from './dryRun.mjs'; import { spec } from '../walk1147.mjs'; import { blockOnRun } from '../rowDeps.mjs';
const a = { session: '77', rows: 'REQ-038,REQ-039,REQ-040' };
dryRunSuite(test, assert, spec, '<span data-run-state>Complete</span>', [['the run is still running', '<span data-run-state>Running</span>'], ['the run state is not shown', '<p>nothing</p>']], a);
test('REQ-1147: an unfinished run blocks every dependent row by name, with the run and its state', async () => {
  const f = await expectOn(spec, '<span data-run-state>Running</span>', a);
  assert.equal(f.length, 3);
  assert.match(f[0], /REQ-038 BLOCKED: run 77 is Running/);
});
test('REQ-1147: a finished run blocks nothing and a missing run blocks all', () => {
  assert.deepEqual(blockOnRun(['A', 'B'], { id: '1', state: 'Succeeded' }), []);
  assert.deepEqual(blockOnRun(['A', 'B'], null).map((r) => r.rag), ['BLOCKED', 'BLOCKED']);
});
