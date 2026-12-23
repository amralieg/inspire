import test from 'node:test';
import assert from 'node:assert/strict';
import { assetFilterCounts, filterByAssets } from '../src/lib/implementControl.js';

const item = (id, urls) => ({ id, latest: { status: 'done', ...urls } });
const GROUPS = [{ key: 'g', items: [
  item('a', { app_url: 'https://a' }),
  item('d', { dashboard_url: 'https://d' }),
  item('g', { genie_space_url: 'https://g' }),
  item('none', {}),
] }];
const ids = (groups) => groups.flatMap((g) => g.items.map((i) => i.id));

test('REQ-091 ticking Apps lists only the builds with an App and unticking restores the list', () => {
  assert.deepEqual(ids(filterByAssets(GROUPS, ['app'])), ['a']);
  assert.deepEqual(ids(filterByAssets(GROUPS, ['dashboard', 'genie_space'])), ['d', 'g']);
  assert.deepEqual(ids(filterByAssets(GROUPS, [])), ['a', 'd', 'g', 'none']);
  const counts = Object.fromEntries(assetFilterCounts(GROUPS[0].items).map((c) => [c.id, c.count]));
  assert.equal(counts.app, 1);
  assert.equal(counts.dashboard, 1);
});
