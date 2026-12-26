// REQ-008 (c139g17): Work page row-level and bulk actions. Clear my queue and Mark all as done write only open records.
// The check reads the real Records.jsx call sites and the real matchOf, then plants a mutation (the open-only narrowing removed) and shows it caught.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { OPEN_STATUSES, matchOf } from '../src/records.js';

const SRC = fs.readFileSync(new URL('../src/Records.jsx', import.meta.url), 'utf8');

// Every bulk write that names a match must wrap its view in openOnly(); returns the offending write lines.
const unnarrowedBulkWrites = (src) => src.split('\n').filter((l) => /match: matchOf\(/.test(l) && !/match: matchOf\(openOnly\(/.test(l));
const openOnlyNarrows = (src) => /const openOnly = \(body\) => \(\{ \.\.\.body, column_filters: \{ \.\.\.\(body\.column_filters \|\| \{\}\), action_status: OPEN_STATUSES \} \}\)/.test(src);

test('REQ-008 must-keep: both bulk writes (Clear my queue, Mark all as done) narrow to open statuses and the button exists', () => {
  assert.equal(openOnlyNarrows(SRC), true);
  assert.deepEqual(unnarrowedBulkWrites(SRC), []);
  assert.equal((SRC.match(/match: matchOf\(openOnly\(/g) || []).length, 2, 'Clear my queue and Mark all as done');
  assert.match(SRC, />Clear my queue<\/button>/);
  const match = matchOf({ mine: true, column_filters: { action_status: OPEN_STATUSES } }, 5);
  assert.deepEqual(match.view.column_filters.action_status, OPEN_STATUSES);
});

test('REQ-008 must-fail: dropping the open-only narrowing from either write is caught', () => {
  const noClear = SRC.replace('matchOf(openOnly({ ...asked, mine: true }), asOf)', 'matchOf({ ...asked, mine: true }, asOf)');
  assert.notEqual(noClear, SRC);
  assert.equal(unnarrowedBulkWrites(noClear).length, 1, 'Clear my queue would also close closed records');
  const noAll = SRC.replace('matchOf(openOnly(asked), matching.as_of_us)', 'matchOf(asked, matching.as_of_us)');
  assert.notEqual(noAll, SRC);
  assert.equal(unnarrowedBulkWrites(noAll).length, 1, 'Mark all as done would also close closed records');
  const noStatus = SRC.replace('action_status: OPEN_STATUSES } })', 'action_status: undefined } })');
  assert.notEqual(noStatus, SRC);
  assert.equal(openOnlyNarrows(noStatus), false, 'openOnly that names no statuses is caught');
});
