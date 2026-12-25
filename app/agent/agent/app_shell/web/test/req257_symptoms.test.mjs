// REQ-257 guard: each symptom the row names, asserted on behaviour. Namespace imports so a pre-fix tree fails on the assertion, not on a missing export.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/freshness.js';
import * as R from '../src/records.js';

const SRC = readFileSync(new URL('../src/Records.jsx', import.meta.url), 'utf8');
const API = readFileSync(new URL('../src/api.js', import.meta.url), 'utf8');
const NOW = Date.parse('2026-11-15T12:00:00Z');
const fresh = { last_success: { ended: '2026-11-15T06:04:00Z' } };
const merge = JSON.parse(readFileSync(new URL('../../examples/entity_matching.json', import.meta.url), 'utf8')).records;

test('symptom "Updated time predates the publish": the banner prints Data refreshed and App published as two stamps', () => {
  const text = F.bannerText(fresh, NOW, false, '2026-11-15T08:00:00Z');
  assert.match(text, /Data refreshed Nov 15, 06:04 AM UTC · App published Nov 15, 08:00 AM UTC/);
});

test('symptom "no row Unmerge in the Merge tab": a merged row names its undo Unmerge and a closed row without a batch offers Reopen', () => {
  assert.equal(R.undoWordOf(merge, true), 'Unmerge');
  assert.equal(R.needsReopen(merge, { id: 'b' }), true);
  assert.equal(R.needsReopen({}, null), true);
  assert.match(SRC, /data-row-undo\b/);
});

test('symptom "no per-row Done to Reopen": the list row carries a Reopen button and Reopen writes status Open', () => {
  assert.match(SRC, /data-row-reopen\b/);
  assert.equal(R.REOPEN, 'Reopen');
  assert.equal(R.REOPENED.action_status, R.NEW);
});

test('symptom "no per-record owner clear": the list row carries Unassign only while an owner is set and it writes an empty owner', () => {
  assert.deepEqual(R.UNASSIGN_VALUES, { action_owner: '' });
  assert.match(SRC, /String\(r\._inspire_owner \|\| ''\)\.trim\(\) && \(\s*<SaveButton[^>]*data-row-unassign/);
});

test('symptom "~15 s list refresh after merge/unmerge": an act that wrote every named record patches those rows and does not reload', () => {
  const rows = [{ _key: 'a', status: 'Open' }, { _key: 'b', status: 'Open' }];
  const patches = R.patchesOf({ written: 2, rows });
  assert.ok(Array.isArray(patches) && patches.length === 2, 'both written rows come back as patches');
  assert.equal(R.patchesOf({ written: 2, rows, conflicts: [{ k: 'x' }] }), null, 'a conflict still reloads');
  assert.equal(R.patchesOf({ written: 1, rows }), null, 'a partial write still reloads');
  assert.match(API, /X-Inspire-Rows/);
});
