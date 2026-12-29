import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const REAL = readFileSync(new URL('../src/Records.jsx', import.meta.url), 'utf8');
const formOf = (src) => {
  const at = src.indexOf('<form className="act-form"');
  return at < 0 ? '' : src.slice(at, src.indexOf('</form>', at));
};
const missing = (src) => ['action_owner', 'name={CHOICE_COLUMN}', 'name="action_due"', 'name="action_note"'].filter((f) => !formOf(src).includes(f));

test('REQ-397: owner, status, due and note live in the one compact Action form', () => {
  assert.deepEqual(missing(REAL), []);
});

test('REQ-397: owner, status, due or note moved out of the form is caught', () => {
  for (const f of ['name="action_owner"', 'name="action_due"', 'name="action_note"']) {
    assert.ok(REAL.includes(f));
    const bad = REAL.replaceAll(f, 'data-moved="x"');
    assert.equal(missing(bad).length, 1, f);
  }
});
