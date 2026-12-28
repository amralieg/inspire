import test from 'node:test';
import assert from 'node:assert/strict';
import { sortMarker, SORTABLE_COLUMNS } from '../src/lib/sortMarker.js';

test('REQ-658: every sortable header carries a marker; the sorted one shows its direction', () => {
  const sort = { key: 'value', dir: 'desc' };
  for (const key of SORTABLE_COLUMNS) assert.ok(sortMarker(sort, key).trim().length === 1, key);
  assert.equal(sortMarker(sort, 'value').trim(), '▼');
  assert.equal(sortMarker({ key: 'value', dir: 'asc' }, 'value').trim(), '▲');
  assert.equal(sortMarker(sort, 'score').trim(), '↕');
  assert.equal(sortMarker(null, 'name').trim(), '↕');
});
