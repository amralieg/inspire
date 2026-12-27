import test from 'node:test';
import assert from 'node:assert/strict';
import * as lib from '../src/lib/tableRelationships.js';

const mk = (i, source) => ({ from: { table: 'a', column: `c${i}` }, to: { table: 'b', column: `c${i}` }, source });

test('REQ-376: a link the person just added shows at once even when more than the cap of suggestions are listed', () => {
  const all = [...Array.from({ length: lib.MAX_LINK_ROWS + 50 }, (_, i) => mk(i, 'name')), mk(9999, 'person')];
  const rows = lib.linkRows(all);
  assert.equal(rows.length, lib.MAX_LINK_ROWS);
  assert.ok(rows.some((l) => l.from.column === 'c9999'), 'the added link is among the rows drawn');
  assert.equal(rows[0].from.column, 'c9999');
});
