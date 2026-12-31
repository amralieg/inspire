// REQ-005 (c139g16): merging groups on Work must not make row actions disappear. A row closed by a group merge keeps its row action
// (Unmerge); the row-actions cell renders it from undoBatchOf; the group merge keeps every record listed. Runs the real records.js code
// path, and reads the row cell of Records.jsx between the closed branch and the open branch.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isClosed, rowChoiceId, undoBatchOf, undoWordOf } from '../src/records.js';

const records = fs.readFileSync(new URL('../src/Records.jsx', import.meta.url), 'utf8');
const BATCH = 'd'.repeat(32);
const PERSON = 'sam.roe@example.com';
const merged = (n) => Array.from({ length: n }, (_, i) => ({ record_key: String(i), _inspire_status: 'Done', _inspire_choice: 'merge', _inspire_closed_batch: BATCH, _inspire_closed_can_undo: true }));
// The closed-row branch of the row-actions cell.
const closedBranch = (src) => { const at = src.indexOf('if (isClosed(r)) {'); return at < 0 ? '' : src.slice(at, src.indexOf('const now = rowChoice', at)); };

test('REQ-005 must-keep: after a group merge every row still has its Unmerge action, and the row cell renders it', () => {
  const rows = merged(4);
  for (const r of rows) {
    assert.ok(isClosed(r));
    assert.equal(undoBatchOf(r, PERSON), BATCH, 'each merged row names the batch to undo');
    assert.equal(rowChoiceId(r), 'merge');
  }
  assert.equal(undoWordOf({ undo: 'Unmerge' }, true), 'Unmerge');
  const cell = closedBranch(records);
  assert.match(cell, /const batch = undoBatchOf\(r, person\);/);
  assert.match(cell, /\{batch && <AskFirst word=\{undoWordOf\(undoMeta, true\)\}[^]*?data-row-undo/);
  assert.match(cell, /return batch \|\| reopens \? \(/, 'the cell is empty only when there is neither an undo nor a reopen');
});

test('REQ-005 must-fail: the planted cell without the undo button is caught, and a row nobody may undo offers none', () => {
  const planted = records.replace(/\{batch && <AskFirst word=\{undoWordOf\(undoMeta, true\)\}/, '{false && <AskFirst word={undoWordOf(undoMeta, true)}');
  assert.notEqual(planted, records, 'the plant changed the source');
  assert.doesNotMatch(closedBranch(planted), /\{batch && <AskFirst word=\{undoWordOf\(undoMeta, true\)\}[^]*?data-row-undo/, 'the plant is detected');
  const [row] = merged(1);
  assert.equal(undoBatchOf({ ...row, _inspire_closed_can_undo: false }, PERSON), '');
  assert.equal(undoBatchOf(row, ''), '');
});
