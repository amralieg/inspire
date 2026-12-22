// REQ-206: the Permission Required modal closes with Escape. The real component runs in Chromium; the planted copy of useModal
// without its Escape handler (the reported defect: Escape did not close it) must be caught by the same check.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPermissionDialog } from './support/permissionHarness.mjs';

async function escapeCloses(opts) {
  const ui = await openPermissionDialog(opts);
  try {
    await ui.page.keyboard.press('Escape');
    return (await ui.closed()) === 1;
  } finally { await ui.close(); }
}

test('must-keep: Escape closes the real Permission Required dialog', async () => {
  assert.equal(await escapeCloses(), true);
});

test('must-fail: a useModal copy without the Escape handler is caught', async () => {
  assert.equal(await escapeCloses({ plant: { 'useModal.js': ["e.key === 'Escape'", "e.key === 'F24'"] } }), false);
});
