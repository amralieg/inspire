// C47 pin REQ-091: Build page side panel filters for Apps, Dashboards, Genie, Alerts; ticking one filters the list; unticking restores it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { built } from './implementFixtures.js';
import { ASSET_FILTERS, assetFilterCounts, filterByAssets } from '../../src/lib/implementControl.js';

const latest = (extra) => ({ ...built(extra), asset_status: JSON.parse(built().asset_status) });
const none = { app_url: '', app_name: '', dashboard_id: '', dashboard_url: '', genie_space_id: '', genie_space_url: '', alert_id: '', alert_url: '' };
const only = (...on) => ({ ...none, ...Object.fromEntries(Object.keys(none).filter((k) => on.some((o) => k.startsWith(o))).map((k) => [k, built()[k]])) });
const item = (id, extra) => ({ id, latest: latest(extra) });
const groups = [{ key: 'g', items: [item('A', only('app')), item('D', only('dashboard')), item('G', only('genie')), item('L', only('alert')), item('AD', only('app', 'dashboard'))] }];
const ids = (gs) => gs.flatMap((g) => g.items.map((i) => i.id));

test('REQ-091: the side panel offers Apps, Dashboards, Genie and Alerts filters', () => {
  const have = ASSET_FILTERS.map(([id]) => id);
  for (const id of ['app', 'dashboard', 'genie_space', 'alert']) assert.ok(have.includes(id), `filter ${id}`);
  const counts = Object.fromEntries(assetFilterCounts(groups[0].items).map((c) => [c.id, c.count]));
  assert.deepEqual([counts.app, counts.dashboard, counts.genie_space, counts.alert], [2, 2, 1, 1], 'each filter counts the builds that hold the asset');
});

test('REQ-091: ticking one filters the list to builds with that asset, ticking two unions them, none restores the full list', () => {
  assert.deepEqual(ids(filterByAssets(groups, ['app'])), ['A', 'AD']);
  assert.deepEqual(ids(filterByAssets(groups, ['alert'])), ['L']);
  assert.deepEqual(ids(filterByAssets(groups, ['genie_space'])), ['G']);
  assert.deepEqual(ids(filterByAssets(groups, ['dashboard', 'alert'])), ['D', 'L', 'AD']);
  assert.deepEqual(ids(filterByAssets(groups, [])), ['A', 'D', 'G', 'L', 'AD'], 'unticking restores the list');
});

test('REQ-091: the Build page renders a checkbox per filter and applies the ticked ones to the list', () => {
  const page = fs.readFileSync(new URL('../../src/pages/ImplementPage.jsx', import.meta.url), 'utf8');
  assert.match(page, /type="checkbox" data-asset-filter=\{entry\.id\}/);
  assert.match(page, /filterByAssets\(/);
});
