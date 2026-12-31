// REQ-289: closed rows offer Reopen, owned rows offer Unassign (clears the owner), and the header shows Data refreshed and App published
// as two times. Planted must-fail: a stub header with one time only is caught; the real functions keep the behaviour.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bannerText } from '../src/freshness.js';
import { needsReopen, UNASSIGN, UNASSIGN_VALUES, REOPEN } from '../src/records.js';

const fresh = { last_success: { ended: '2026-12-01T06:04:00Z' } };
const both = (t) => /Data refreshed/.test(t) && /App published/.test(t);
const stubBanner = (f) => `Data refreshed ${f.last_success.ended}`;

test('REQ-289 must-fail: a header showing only the refresh time is caught', () => {
  assert.equal(both(stubBanner(fresh)), false);
});

test('REQ-289 must-keep: Data refreshed and App published show separately; Reopen and Unassign exist', () => {
  assert.equal(both(bannerText(fresh, Date.parse('2026-12-01T09:00:00Z'), true, '2026-12-01T05:00:00Z')), true);
  assert.equal(REOPEN, 'Reopen');
  assert.equal(UNASSIGN, 'Unassign');
  assert.deepEqual(UNASSIGN_VALUES, { action_owner: '' });
  assert.equal(needsReopen({}, null), true, 'a closed row with no undo batch offers Reopen');
});

const records = readFileSync(new URL('../src/Records.jsx', import.meta.url), 'utf8');
const work = readFileSync(new URL('../src/Work.jsx', import.meta.url), 'utf8');

test('REQ-289: Reopen is rendered on the row and on the drawer, each only for a closed writable record that needs it', () => {
  assert.match(records, /closed && !readOnly && !work && needsReopen\(meta, undoBatch\) && \(\s*<AskFirst word=\{REOPEN\}[^>]*data-reopen /);
  assert.match(records, /reopens && <AskFirst word=\{REOPEN\}[^>]*data-row-reopen/);
  assert.match(records, /const reopens = !everything && needsReopen\(undoMeta, batch\)/);
  assert.match(records, /write="drawer:reopen"/);
  assert.match(records, /write=\{`reopen:\$\{keyOf\(r\)\}`\}/);
});

test('REQ-289: the work labels are Clear my queue (button and confirm) and Mark all as done', () => {
  assert.equal((records.match(/Clear my queue/g) || []).length, 3);
  assert.match(records, /label="Clear my queue"/);
  assert.match(records, /data-clear-confirm onClick=\{\(\) => clearMyQueue\(\)\}>Clear my queue</);
  assert.match(work, /matching \? 'Mark all as done' : 'Resolve'/);
});
