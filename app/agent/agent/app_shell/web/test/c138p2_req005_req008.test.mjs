// c138p2 REQ-005 / REQ-008: node-only proofs (no browser) that the Work page keeps row actions after a group merge,
// and that Clear my queue / Mark all as done write only open records. Both rows were already satisfied; these pin them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { OPEN_STATUSES, CLOSED_STATUSES, isClosed, matchOf, undoBatchOf, rowChoiceId } from '../src/records.js';

const records = fs.readFileSync(new URL('../src/Records.jsx', import.meta.url), 'utf8');
const BATCH = 'c'.repeat(32);
const PERSON = 'sam.roe@example.com';
const afterMerge = (n) => Array.from({ length: n }, (_, i) => ({ record_key: String(i), _inspire_status: 'Done', _inspire_choice: 'merge', _inspire_closed_batch: BATCH, _inspire_closed_can_undo: true }));

test('REQ-005 must-keep: every row of a merged group still names the batch to Unmerge, so the group and each row keep their action', () => {
  const rows = afterMerge(3);
  assert.ok(rows.every(isClosed));
  assert.deepEqual([...new Set(rows.map((r) => undoBatchOf(r, PERSON)))], [BATCH]);
  assert.ok(rows.every((r) => rowChoiceId(r) === 'merge'));
});

test('REQ-005 must-fail: a row closed by someone who may not undo it, or a viewer with no identity, offers no Unmerge', () => {
  const [row] = afterMerge(1);
  assert.equal(undoBatchOf({ ...row, _inspire_closed_can_undo: false }, PERSON), '');
  assert.equal(undoBatchOf(row, ''), '');
});

test('REQ-008 must-keep: the bulk match covers only open statuses, for the person\'s own queue', () => {
  const body = { mine: true, filters: {}, column_filters: { action_status: OPEN_STATUSES } };
  const match = matchOf(body, 123);
  assert.deepEqual(match.view.column_filters.action_status, OPEN_STATUSES);
  assert.equal(match.view.mine, true);
  assert.ok(CLOSED_STATUSES.length > 0 && CLOSED_STATUSES.every((s) => !match.view.column_filters.action_status.includes(s)), 'no closed status is ever written');
});

test('REQ-008 must-fail: Clear my queue and Mark all as done cannot be built without the open-only narrowing', () => {
  assert.match(records, /clearMyQueue = async \(\) => \{[\s\S]*?matchOf\(openOnly\(\{ \.\.\.asked, mine: true \}\), asOf\)[\s\S]*?\{ action_status: DONE \}/);
  assert.match(records, /matching \? \{ match: matchOf\(openOnly\(asked\), matching\.as_of_us\) \}/);
  assert.match(records, />Clear my queue<\/button>/);
});
