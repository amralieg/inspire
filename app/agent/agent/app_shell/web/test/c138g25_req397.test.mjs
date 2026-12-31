// REQ-397 (c138g25): the record panel has one primary action, a short secondary row, and one compact Action form with one note box.
// Source-level proof that runs without a browser; the browser walk of the same rows is req397RecordPanel.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SRC = readFileSync(new URL('../src/Records.jsx', import.meta.url), 'utf8');
const count = (text, re) => (text.match(re) || []).length;

// The primary buttons inside the drawer's action row, and the secondary controls beside them.
const acts = (src) => {
  const at = src.indexOf('className="dr-acts"');
  return src.slice(at, src.indexOf('</section>', at));
};

test('the action row has one primary button, a short secondary row and More for the rest (must-fail and must-keep)', () => {
  const planted = '<div className="dr-acts"><button className="btn btn--pri"/><button className="btn btn--pri"/></div></section>';
  assert.equal(count(acts(planted), /btn--pri/g), 2, 'positive control: two primaries are counted');
  const row = acts(SRC);
  assert.equal(count(row, /btn--pri/g), 1, 'one primary action');
  assert.equal(count(row, /data-act=\{QUICK_CLOSE\./g), 2, 'Resolve and Not an issue, the only two other closing buttons: ');
  assert.match(row, /<SnoozeButton/);
  assert.match(row, /<MoreMenu items=\{menu\}/);
  // Everything else lives behind More, not in the row.
  for (const label of ["'Give to someone", 'DRAFT_LABEL', "'Ask Genie to fix'"]) {
    assert.ok(SRC.includes(label), `${label} is in the More menu`);
    assert.equal(row.includes(label), false, `${label} is not a button in the row`);
  }
});

test('owner, status, due and note are one form with one note box (must-fail and must-keep)', () => {
  const form = SRC.slice(SRC.indexOf('<form className="act-form"'), SRC.indexOf('</form>', SRC.indexOf('<form className="act-form"')));
  assert.equal(count(SRC, /<form className="act-form"/g), 1, 'one Action form');
  for (const name of ['action_owner', 'name={CHOICE_COLUMN}', 'action_due', 'action_note']) assert.ok(form.includes(name), `${name} is in the one form`);
  assert.equal(count(form, /name="action_note"/g), 1, 'one note box');
  assert.equal(count(SRC, /name="action_note"/g), 1, 'no second note box anywhere in the panel');
  assert.equal(count(SRC, /Add a note/g), 0, 'no separate Add a note block');
});
