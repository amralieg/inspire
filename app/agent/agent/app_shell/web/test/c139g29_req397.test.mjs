// REQ-397 (c139g29, PRESENT): the record panel offers one primary action, a short secondary row and one compact Action form with one note box.
// The checker reads src/Records.jsx; each must-fail case plants a mutation of that source and the checker must flag it, the must-keep case is the real file.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const REAL = readFileSync(new URL('../src/Records.jsx', import.meta.url), 'utf8');
const count = (t, re) => (t.match(re) || []).length;

// Returns the list of REQ-397 violations in a Records.jsx source.
function violations(src) {
  const out = [];
  const at = src.indexOf('className="dr-acts"');
  const row = at < 0 ? '' : src.slice(at, src.indexOf('</section>', at));
  if (count(row, /btn--pri/g) !== 1) out.push('primary-count');
  if (count(row, /data-act=\{QUICK_CLOSE\./g) > 2) out.push('closing-buttons-in-row');
  for (const label of ["'Give to someone", 'DRAFT_LABEL', "'Ask Genie to fix'"]) if (row.includes(label)) out.push(`row-has:${label}`);
  if (!/<MoreMenu items=\{menu\}/.test(row)) out.push('no-more-menu');
  if (count(src, /<form className="act-form"/g) !== 1) out.push('form-count');
  if (count(src, /name="action_note"/g) !== 1) out.push('note-box-count');
  if (count(src, /Add a note/g) !== 0) out.push('separate-note-block');
  return out;
}
const mutate = (from, to) => {
  assert.ok(REAL.includes(from), `mutation anchor exists: ${from}`);
  return REAL.replace(from, to);
};

test('REQ-397 must-keep: the real record panel has no violation', () => {
  assert.deepEqual(violations(REAL), []);
});

test('REQ-397 must-fail: a second primary button in the action row is caught', () => {
  const at = REAL.indexOf('className="dr-acts"');
  const i = REAL.indexOf('<SnoozeButton', at);
  assert.ok(i > at);
  assert.ok(violations(REAL.slice(0, i) + '<button type="button" className="btn btn--pri">Extra</button>' + REAL.slice(i)).includes('primary-count'));
});

test('REQ-397 must-fail: a second note box is caught', () => {
  const at = REAL.indexOf('name="action_note"');
  assert.ok(at > 0);
  const bad = REAL.slice(0, at) + 'name="action_note" /><textarea name="action_note"' + REAL.slice(at + 'name="action_note"'.length);
  assert.ok(violations(bad).includes('note-box-count'));
});

test('REQ-397 must-fail: a separate Add a note block and a second Action form are caught', () => {
  assert.ok(violations(REAL + '\n<h3>Add a note</h3>').includes('separate-note-block'));
  assert.ok(violations(REAL + '\n<form className="act-form">').includes('form-count'));
});

test('REQ-397 must-fail: Draft or Ask Genie as a row button instead of a More item is caught', () => {
  const at = REAL.indexOf('className="dr-acts"');
  const i = REAL.indexOf('<SnoozeButton', at);
  assert.ok(violations(REAL.slice(0, i) + '<button>{DRAFT_LABEL}</button>' + REAL.slice(i)).includes('row-has:DRAFT_LABEL'));
});
