// REQ-257 (PRESENT): a closed row can be reopened or unmerged, and "Data refreshed" / "App published" show apart.
// Must-keep: the real records.js and freshness.js. Must-fail: stubs with the behaviour broken (no Reopen, publish time merged away) fail the same check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bannerText } from '../src/freshness.js';
import * as records from '../src/records.js';

const NOW = Date.parse('2026-11-15T12:00:00Z');
const fresh = { last_success: { ended: '2026-11-15T06:04:00Z' } };

const problems = (rec, banner) => {
  const out = [];
  if (rec.needsReopen({}, null) !== true) out.push('closed row without a batch has no Reopen');
  if (rec.needsReopen({}, { id: 'b' }) !== false) out.push('status-only close with a batch shows a second button');
  if (rec.undoWordOf({}, true) !== rec.REOPEN) out.push('undo word is not Reopen');
  const text = banner(fresh, NOW, false, '2026-11-15T08:00:00Z');
  if (!/Data refreshed .*UTC · App published .*UTC/.test(text)) out.push('refresh and publish not shown apart');
  return out;
};

test('REQ-257 must-keep: the real code passes the check', () => {
  assert.deepEqual(problems(records, bannerText), []);
});

test('REQ-257 planted: a stub with no per-row Reopen is caught', () => {
  const stub = { ...records, needsReopen: () => false };
  assert.deepEqual(problems(stub, bannerText), ['closed row without a batch has no Reopen']);
});

test('REQ-257 planted: a banner that drops the publish time is caught', () => {
  const stub = (snapshot, now, flag) => bannerText(snapshot, now, flag, '');
  assert.deepEqual(problems(records, stub), ['refresh and publish not shown apart']);
});
