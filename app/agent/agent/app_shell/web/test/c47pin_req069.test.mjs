// REQ-069 (c47 pin): the Cursor-port features that reached the base: Work status tabs with counts, the Fix this link on the trend tiles,
// and the Fix this link opening the Work list on a focus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FOCUSES, UNCHECKED_TAB, fixThis, tabCount, workTabs } from '../src/links.js';
import { trendTiles } from '../src/trends.js';

const TRENDS = {
  open: { n: 7, overdue: 2, unassigned: 3, ages: { '0-7': 2, '8-30': 4, over_30: 1 }, money: 4200 },
  false_alarms: { closed: 10, dismissed: 4, rate: 0.4, reasons: [] },
  first_action: { n: 5, median_hours: 30.5, waiting: 2 },
};

test('REQ-069: the Work tabs are Open, the page status choices, Could not be checked, Mine and All, each with its own count', () => {
  const tabs = workTabs([{ id: 'New', label: 'New' }, { id: 'Done', label: 'Done' }]);
  assert.deepEqual(tabs.map(([id]) => id), ['open', 'New', 'Done', UNCHECKED_TAB, 'mine', 'all']);
  const counts = { open: 5, mine: 2, all: 9, unchecked: 1, choices: { New: 3, Done: 0 } };
  assert.deepEqual(['open', 'New', 'Done', UNCHECKED_TAB, 'mine', 'all'].map((id) => tabCount(counts, id)), [5, 3, 0, 1, 2, 9]);
  assert.equal(tabCount(null, 'all'), null);
});

test('REQ-069: Fix this on a trend tile runs the fix with the focus of that tile, and is absent when there is nothing to fix', () => {
  const fixes = [];
  const tiles = trendTiles(TRENDS, { onFix: (o) => fixes.push(o) });
  const overdue = tiles.find((t) => t.id === 'overdue');
  const unassigned = tiles.find((t) => t.id === 'unassigned');
  assert.equal(overdue.action.label, 'Fix this');
  overdue.action.run();
  unassigned.action.run();
  assert.deepEqual(fixes, [{ focus: 'overdue' }, { focus: 'unassigned' }]);
  assert.ok(FOCUSES.overdue && FOCUSES.unassigned);
  const calm = trendTiles({ ...TRENDS, open: { ...TRENDS.open, overdue: 0, unassigned: 0 } }, { onFix: () => {} });
  assert.equal(calm.find((t) => t.id === 'overdue').action, null);
  assert.equal(trendTiles(TRENDS, {}).find((t) => t.id === 'overdue').action, null, 'no fix handler, no link');
});

test('REQ-069: fixThis with a focus returns a view state the Work list can open', () => {
  const out = fixThis({ records: { columns: [] } }, [], null, null, { focus: 'overdue' });
  assert.ok(out && typeof out === 'object');
  assert.match(JSON.stringify(out), /overdue/);
});
