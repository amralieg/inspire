import test from 'node:test';
import assert from 'node:assert/strict';
import { filterByAssets } from '../../src/lib/implementControl.js';

const mk = (id, ...have) => ({ id, latest: { app_url: have.includes('app') ? 'u' : '', dashboard_url: have.includes('dashboard') ? 'u' : '', genie_space_url: have.includes('genie') ? 'u' : '', alert_url: have.includes('alert') ? 'u' : '', asset_status: {} } });
const groups = [{ key: 'g', items: [mk('A', 'app'), mk('D', 'dashboard'), mk('AD', 'app', 'dashboard')] }];
const ids = (gs) => gs.flatMap((g) => g.items.map((i) => i.id));
const behaves = (fn) => { assert.deepEqual(ids(fn(groups, ['app'])), ['A', 'AD']); assert.deepEqual(ids(fn(groups, [])), ['A', 'D', 'AD']); };

test('REQ-091: must-fail: a planted filter that ignores the ticked asset is caught', () => {
  assert.throws(() => behaves((gs) => gs));
});

test('REQ-091: must-keep: the real filterByAssets lists only App builds when Apps is ticked and restores on untick', () => {
  behaves(filterByAssets);
});
