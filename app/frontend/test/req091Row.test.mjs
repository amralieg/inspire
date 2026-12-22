// REQ-091 row guard: the Build page filter for Apps, Dashboards, Genie and Alerts lists only builds holding a ticked asset; none ticked restores the list.
// Must-fail: stubs of the filter that ignore the ticks, or hide the list when none is ticked, fail the check. Must-keep: the real module passes.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as real from '../src/lib/implementControl.js';
import { built } from './ui/implementFixtures.js';

const none = { app_url: '', app_name: '', dashboard_id: '', dashboard_url: '', genie_space_id: '', genie_space_url: '', alert_id: '', alert_url: '' };
const only = (...on) => ({ ...none, ...Object.fromEntries(Object.keys(none).filter((k) => on.some((o) => k.startsWith(o))).map((k) => [k, built()[k]])) });
const holds = (...kinds) => ({ id: kinds.join('+'), latest: { ...built(only(...kinds)), asset_status: JSON.parse(built().asset_status) } });
const groups = () => [{ key: 'g', items: [holds('app'), holds('dashboard'), holds('genie_space'), holds('alert'), holds('app', 'dashboard')] }];
const ids = (gs) => gs.flatMap((g) => g.items.map((i) => i.id));

function check(filterByAssets) {
  assert.deepEqual(ids(filterByAssets(groups(), ['app'])), ['app', 'app+dashboard']);
  assert.deepEqual(ids(filterByAssets(groups(), ['alert'])), ['alert']);
  assert.deepEqual(ids(filterByAssets(groups(), ['dashboard', 'alert'])), ['dashboard', 'alert', 'app+dashboard']);
  assert.equal(ids(filterByAssets(groups(), [])).length, 5, 'nothing ticked restores the full list');
}

test('REQ-091 must-fail: a filter that ignores the ticks is caught', () => {
  assert.throws(() => check((gs) => gs));
});

test('REQ-091 must-fail: a filter that hides everything when nothing is ticked is caught', () => {
  assert.throws(() => check((gs, on) => (on.length ? real.filterByAssets(gs, on) : [])));
});

test('REQ-091 must-keep: the real filter passes, and the four filters are offered', () => {
  check(real.filterByAssets);
  const have = real.ASSET_FILTERS.map(([id]) => id);
  for (const id of ['app', 'dashboard', 'genie_space', 'alert']) assert.ok(have.includes(id), id);
});
