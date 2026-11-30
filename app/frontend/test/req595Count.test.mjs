// REQ-595a/b: the run row counts only built MVPs, names stopped builds apart, and value sort puts use cases with no value last.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runFigureParts, compareNullsLast } from '../src/lib/reviewFigures.js';

const base = { use_cases: 4, domains: 2 };
const mvpText = (figures) => runFigureParts({ ...base, ...figures }).slice(2).join(' | ');

test('595b: two failed builds never read as MVPs built', () => {
  const text = mvpText({ mvps_started: 2, mvps_live: 0, mvps_failed: 2 });
  assert.doesNotMatch(text, /2 MVPs/);
  assert.match(text, /2 builds stopped/);
});

test('595b: one built and one failed reads 1 MVP built', () => {
  const text = mvpText({ mvps_started: 2, mvps_live: 1, mvps_failed: 1 });
  assert.match(text, /1 MVP built/);
  assert.match(text, /1 build stopped/);
});

test('595a: value 5, none, 9 sorts 9, 5, none high to low and 5, 9, none low to high', () => {
  const rows = [5, null, 9];
  const sorted = (sign) => [...rows].sort((a, b) => compareNullsLast(a, b, sign));
  assert.deepEqual(sorted(-1), [9, 5, null]);
  assert.deepEqual(sorted(1), [5, 9, null]);
});
