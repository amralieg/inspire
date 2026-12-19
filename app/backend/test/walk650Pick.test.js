'use strict';
// REQ-650 / T-650-pick: walk650 must click the use case row's value box button (Calculate value / Edit value), never the bare "Edit" that matches the use case title's pencil
// (run 1059682304875168: click timeout 30 s, Terms page not reached at both viewports). Must-fail on the base: no VALUE_BUTTON export and a bare Edit alternative.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('T-650-pick: walk650 value button matches the value box only, scoped to the --uc row', async () => {
  const { VALUE_BUTTON } = await import('../../scripts/live_walk/walk650.mjs');
  assert.ok(VALUE_BUTTON instanceof RegExp, 'walk650 must export VALUE_BUTTON');
  assert.ok(VALUE_BUTTON.test('Edit value for Grow Revenue'));
  assert.ok(VALUE_BUTTON.test('Calculate value'));
  assert.ok(!VALUE_BUTTON.test('Edit'), 'bare Edit is the title pencil');
  assert.ok(!VALUE_BUTTON.test('Edit Grow Revenue from New Customers'));
  const src = fs.readFileSync(path.join(__dirname, '../../scripts/live_walk/walk650.mjs'), 'utf8');
  assert.match(src, /rowOfUc\(page, a\.uc\)/);
});
