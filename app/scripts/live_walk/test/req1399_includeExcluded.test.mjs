// REQ-1399: the walk stayed on Classify because its fixture tables sat in Excluded; includeExcluded must tick them and press Include selected.
import test from 'node:test'; import assert from 'node:assert/strict';
import { includeExcluded } from '../nextGate.mjs';

function fakePage(excluded) {
  const log = [];
  const list = {
    locator: (sel) => { const fqn = /"(.+)"/.exec(sel)[1];
      return { count: async () => (excluded.has(fqn) ? 1 : 0), getByRole: () => ({ check: async () => log.push(`check ${fqn}`) }) }; },
    getByRole: (_r, o) => ({ click: async () => log.push(`click ${o.name}`) }),
  };
  return { log, page: { locator: () => list } };
}

test('REQ-1399 must-fail: planted excluded tables are ticked, then Include selected is pressed once', async () => {
  const { page, log } = fakePage(new Set(['c.s.dev_a', 'c.s2']));
  const moved = await includeExcluded(page, ['c.s.dev_a', 'c.s2.dev_b', 'c.s3.t']);
  assert.deepEqual(moved, ['c.s.dev_a', 'c.s2']); // table, else its excluded schema
  assert.deepEqual(log, ['check c.s.dev_a', 'check c.s2', 'click Include selected']);
});

test('REQ-1399 must-keep: nothing excluded, nothing pressed', async () => {
  const { page, log } = fakePage(new Set());
  assert.deepEqual(await includeExcluded(page, ['c.s.t']), []);
  assert.deepEqual(log, []);
});
