import test from 'node:test';
import assert from 'node:assert/strict';
import { sameLink } from '../src/lib/tableRelationships.js';
import { runProgress } from '../src/lib/valueBulk.js';

const side = (table, column) => ({ table, column });
const AB = { from: side('main.s.a', 'k'), to: side('main.s.b', 'k') };
const BA = { from: side('main.s.b', 'k'), to: side('main.s.a', 'k') };
const directionalSameLink = (x, y) => x.from.table === y.from.table && x.from.column === y.from.column && x.to.table === y.to.table && x.to.column === y.to.column;
const reverseIsDuplicate = (same) => same(AB, BA) === true;

test('REQ-394: a planted direction-sensitive check misses the reverse link, the real one catches it', () => {
  assert.equal(reverseIsDuplicate(directionalSameLink), false);
  assert.equal(reverseIsDuplicate(sameLink), true);
});

const rows = [{ id: 'a', state: 'done', yearly: { total: { amount: 10, unit: 'USD' } } }, { id: 'b', state: 'skipped' }, { id: 'c', state: 'running' }];
const naiveProgress = (r) => ({ total: r.length });
const bulkBarExcludesSkipped = (progress) => progress(rows).total === 2;

test('REQ-441-status: a planted count that includes server-skipped rows is caught, the real bar counts only attempted ones', () => {
  assert.equal(bulkBarExcludesSkipped(naiveProgress), false);
  assert.equal(bulkBarExcludesSkipped(runProgress), true);
  assert.equal(runProgress(rows).label, '1 of 2 calculated');
});
