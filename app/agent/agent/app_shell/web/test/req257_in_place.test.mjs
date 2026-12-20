// REQ-257: an act updates the row in place. The server returns the written rows; the list reloads only when it cannot patch them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { patchesOf, patchRows } from '../src/records.js';

const wrote = { written: ['k1'], conflicts: [], conflicts_count: 0, left_out: 0, batch_id: 'b', rows: [{ record_key: 'k1', _inspire_version: '2', _inspire_status: 'Done', _inspire_owner: null, _inspire_choice: 'merge' }] };

test('a clean act of one record patches that row, with no list reload', () => {
  const patches = patchesOf(wrote);
  assert.equal(patches.length, 1);
  const rows = patchRows([{ record_key: 'k1', _inspire_version: '1', _inspire_status: 'New', name: 'A' }, { record_key: 'k2', _inspire_status: 'New' }], new Map(patches.map((r) => [r.record_key, r])));
  assert.deepEqual(rows[0], { record_key: 'k1', _inspire_version: '2', _inspire_status: 'Done', _inspire_owner: null, _inspire_choice: 'merge', name: 'A' });
  assert.equal(rows[1]._inspire_status, 'New');
});

test('a conflict, a left-out record, a match write or an undo reloads the list', () => {
  assert.equal(patchesOf(undefined), null);
  assert.equal(patchesOf({ ...wrote, conflicts_count: 1 }), null);
  assert.equal(patchesOf({ ...wrote, left_out: 1 }), null);
  assert.equal(patchesOf({ ...wrote, matched: 5 }), null);
  assert.equal(patchesOf({ ...wrote, written: ['k1', 'k2'] }), null);
});
