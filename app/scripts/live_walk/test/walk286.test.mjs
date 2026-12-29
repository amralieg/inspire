import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec, VIBE } from '../walk286.mjs';
const tile = (l, n) => `<div class="kpi"><div class="kpi-l">${l}</div><div class="kpi-v">1</div>${n ? `<div class="kpi-note" data-kpi-note="">${n}</div>` : ''}</div>`;
const page = (...t) => `<section class="kpis">${t.join('')}</section>`;
const good = page(tile('Stores', 'Stores on the list'), tile('Revenue', 'Sum of paid orders'), tile('Orders', 'Orders placed'));
dryRunSuite(test, assert, spec, good, [
  ['one tile has no note', page(tile('Stores', 'Stores on the list'), tile('Revenue'), tile('Orders', 'Orders placed'))],
  ['no tile has a note', page(tile('Stores'), tile('Revenue'))],
  ['a note is empty', page(tile('Stores', ' '), tile('Revenue', 'Sum of paid orders'))],
  ['there is only one tile', page(tile('Stores', 'Stores on the list'))],
]);
test('REQ-286: the walk adds the vibe named in the row', () => assert.equal(VIBE, 'Add a plain note under each KPI that says what it counts'));
