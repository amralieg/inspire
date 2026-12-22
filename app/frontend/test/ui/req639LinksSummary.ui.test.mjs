import test from 'node:test';
import assert from 'node:assert/strict';
import { linksSummary } from '../../src/lib/linksSummary.js';

test('REQ-639: the summary counts links and tables and says what was checked', () => {
  assert.equal(linksSummary(2, 3), 'Found 2 links in 3 tables. Checked declared keys and matching column names.');
  assert.match(linksSummary(1, 2), /^Found 1 link in 2 tables\./);
  assert.match(linksSummary(0, 4), /^No links found in 4 tables\./);
});

test('REQ-639: tables that could not be read are named, never reported as checked', () => {
  const text = linksSummary(1, 5, 2);
  assert.match(text, /2 tables could not be read/);
  assert.doesNotMatch(text, /Checked declared keys/);
  assert.match(linksSummary(0, 3, 1), /1 table could not be read, so links to it were not checked\./);
});
