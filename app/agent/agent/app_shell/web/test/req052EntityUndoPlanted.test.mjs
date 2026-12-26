import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { undoWordOf } from '../src/records.js';

// REQ-052 (PRESENT): entity matching offers Merge, Unmerge and a group Merge / Unmerge. The must-fail case plants a temp copy of the real
// page definition with the undo words removed; the must-keep case checks the real definition through the real undoWordOf.
const REAL = JSON.parse(readFileSync(new URL('../../examples/entity_matching.json', import.meta.url), 'utf8')).records;

function check(meta) {
  assert.equal(undoWordOf(meta, false), 'Unmerge', 'a merged pair offers Unmerge, not Undo');
  assert.equal(meta.choices.find((c) => c.id === 'merge')?.label, 'Merge');
  assert.equal(meta.group?.choice, 'merge');
  assert.equal(meta.group.label, 'Merge group');
  assert.equal(meta.group.undo, 'Unmerge group');
}

test('REQ-052 must-fail: a page definition with no undo word is caught', () => {
  const planted = structuredClone(REAL);
  delete planted.undo;
  assert.throws(() => check(planted), assert.AssertionError);
});

test('REQ-052 must-fail: a page definition with no group action is caught', () => {
  const planted = structuredClone(REAL);
  delete planted.group;
  assert.throws(() => check(planted), assert.AssertionError);
});

test('REQ-052 must-keep: the real entity matching page offers Merge, Unmerge, Merge group and Unmerge group', () => {
  check(REAL);
});
