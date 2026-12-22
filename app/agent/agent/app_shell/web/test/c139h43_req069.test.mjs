// REQ-069: Work tabs with counts and Fix this on trend tiles. Must-keep on the real modules, must-fail on planted stubs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as links from '../src/links.js';
import * as trends from '../src/trends.js';

const TRENDS = {
  open: { n: 7, overdue: 2, unassigned: 3, ages: { '0-7': 2, '8-30': 4, over_30: 1 }, money: 4200 },
  false_alarms: { closed: 10, dismissed: 4, rate: 0.4, reasons: [] },
  first_action: { n: 5, median_hours: 30.5, waiting: 2 },
};

function checkFix(trendTiles) {
  const fixes = [];
  const tile = trendTiles(TRENDS, { onFix: (o) => fixes.push(o) }).find((t) => t.id === 'overdue');
  assert.ok(tile.action, 'no Fix this link on a tile with work');
  tile.action.run();
  assert.deepEqual(fixes, [{ focus: 'overdue' }], 'Fix this ran with the wrong focus');
  const calm = trendTiles({ ...TRENDS, open: { ...TRENDS.open, overdue: 0 } }, { onFix: () => {} });
  assert.equal(calm.find((t) => t.id === 'overdue').action, null, 'Fix this shown with nothing to fix');
}

function checkTabs(l) {
  const tabs = l.workTabs([{ id: 'New', label: 'New' }]);
  assert.deepEqual(tabs.map(([id]) => id), ['open', 'New', l.UNCHECKED_TAB, 'mine', 'all'], 'tab set differs');
  assert.equal(l.tabCount({ open: 5, mine: 2, all: 9, unchecked: 1, choices: { New: 3 } }, 'New'), 3, 'tab count differs');
}

test('REQ-069 must-keep: real Fix this link and Work tabs', () => {
  checkFix(trends.trendTiles);
  checkTabs(links);
});

test('REQ-069 must-fail: a Fix this link that is always absent or ignores its tile is caught', () => {
  const noLink = (t, o) => trends.trendTiles(t, o).map((x) => ({ ...x, action: null }));
  assert.throws(() => checkFix(noLink), /no Fix this link/);
  const wrongFocus = (t, o) => trends.trendTiles(t, { onFix: () => o.onFix({ focus: 'other' }) });
  assert.throws(() => checkFix(wrongFocus), /wrong focus|no Fix this/);
});

test('REQ-069 must-fail: Work tabs without the Could not be checked tab are caught', () => {
  const broken = { ...links, workTabs: (c) => links.workTabs(c).filter(([id]) => id !== links.UNCHECKED_TAB) };
  assert.throws(() => checkTabs(broken), /tab set differs/);
});
