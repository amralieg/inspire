// c30 planK2 (RC11KF-K01-01): merge offers never form a cycle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { planRuns } from '../../src/lib/runPlanner.js';

test('T-587-UI-07: merge offers never form a cycle (all domains small: one target, no offer back)', () => {
  const d = (name, n, signal) => ({ name, signal, tables: Array.from({ length: n }, (_, i) => `c.s.${name}${i}`) });
  const { mergeOffers } = planRuns({ domains: [d('Customer', 3, 1), d('Sales', 2, 5), d('Supplier', 1, 2)], hubs: [] });
  const targets = new Set(mergeOffers.map((o) => o.into));
  assert.deepEqual([...targets], ['Sales']);
  assert.ok(mergeOffers.every((o) => !targets.has(o.domain)));
});
