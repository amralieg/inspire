// REQ-257 (c138g25): per-row Unmerge, owner clear and Reopen on the list, and "Data refreshed" and "App published" shown apart.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bannerText } from '../src/freshness.js';
import { needsReopen, undoWordOf, REOPEN, UNASSIGN_VALUES } from '../src/records.js';

const SRC = readFileSync(new URL('../src/Records.jsx', import.meta.url), 'utf8');
const NOW = Date.parse('2026-11-15T12:00:00Z');
const fresh = { last_success: { ended: '2026-11-15T06:04:00Z' } };

test('the banner names the refresh and the publish apart; no publish time prints no App published (must-fail and must-keep)', () => {
  const both = bannerText(fresh, NOW, false, '2026-11-15T08:00:00Z');
  assert.match(both, /Data refreshed .*UTC · App published .*UTC/);
  const refreshOnly = bannerText(fresh, NOW, false, '');
  assert.match(refreshOnly, /^Data refreshed /);
  assert.equal(/App published/.test(refreshOnly), false, 'an unknown publish time is not invented');
});

test('a closed row offers Reopen when its close carries no choice, and Unmerge when it does (must-fail and must-keep)', () => {
  const meta = JSON.parse(readFileSync(new URL('../../examples/entity_matching.json', import.meta.url), 'utf8')).records;
  assert.equal(needsReopen({}, null), true, 'a close with no undo batch needs its own Reopen');
  assert.equal(needsReopen({}, { id: 'b' }), false, 'a status-only close with a batch: the undo button already says Reopen');
  assert.equal(undoWordOf({}, true), REOPEN);
  assert.equal(undoWordOf(meta, true), 'Unmerge');
  assert.equal(needsReopen(meta, { id: 'b' }), true, 'a merged row carries Unmerge and can also Reopen');
  assert.deepEqual(UNASSIGN_VALUES, { action_owner: '' });
});

test('the list row wires Unmerge/Undo, Reopen and Unassign, the last only while an owner is set', () => {
  const row = SRC.slice(SRC.indexOf("key: '_next'"));
  assert.match(row, /data-row-undo\b/);
  assert.match(row, /data-row-reopen\b/);
  assert.match(row, /String\(r\._inspire_owner \|\| ''\)\.trim\(\) && \(\s*<SaveButton[^>]*data-row-unassign/);
});
