// C47 pin REQ-005: merging groups on Work must not make row actions disappear (the merged rows keep their row action, Unmerge).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isClosed, rowChoiceId, undoBatchOf, undoWordOf } from '../src/records.js';

const kinds = JSON.parse(fs.readFileSync(new URL('../../kinds.json', import.meta.url), 'utf8'));
const parts = fs.readFileSync(new URL('../src/KindParts.jsx', import.meta.url), 'utf8');
const BATCH = 'b'.repeat(32);
const PERSON = 'sam.roe@example.com';
const merged = { record_key: '1', _inspire_status: 'Done', _inspire_choice: 'merge', _inspire_closed_batch: BATCH, _inspire_closed_can_undo: true, _inspire_closed_by: PERSON };

test('REQ-005: a row closed by a group merge still names its batch and the kind\'s Unmerge word, so its row action stays', () => {
  const entity = Object.values(kinds).flatMap((v) => (Array.isArray(v) ? v : [v])).find((k) => k && k.undo_label === 'Unmerge' && k.group?.choice === 'merge');
  assert.ok(entity, 'a kind with a merge group names Unmerge as its undo word');
  assert.equal(isClosed(merged), true);
  assert.equal(rowChoiceId(merged), 'merge');
  assert.equal(undoBatchOf(merged, PERSON), BATCH, 'the merged row carries the batch to undo');
  assert.equal(undoWordOf({ undo: entity.undo_label }), 'Unmerge');
  assert.equal(undoBatchOf({ ...merged, _inspire_status: 'Open' }, PERSON), '', 'an open row has no undo (it shows its decision buttons)');
});

test('REQ-005: the row renders Unmerge for a merged row and the decision buttons for an open one; the group merge keeps every record in the list', () => {
  assert.match(parts, /\{batch && !undoing && <button type="button" className="link" data-unmerge onClick=\{\(\) => setUndoing\(true\)\}>/, 'a merged row shows its Unmerge');
  assert.match(parts, /\{!closed && canAct && choices\.map\(\(c\) => \(/, 'an open row shows its decision buttons');
  assert.match(parts, /The records stay in the list, and one Undo puts them back\./, 'the group merge keeps the records listed');
  assert.match(parts, /undoable && !asking && <button type="button" className="link" data-group-unmerge/, 'the group offers Unmerge group');
});
