// REQ-217: the Close button on Permission Required is clickable (nothing covers it) and closes the one dialog. The real component
// runs in Chromium; a planted ModalDialog copy that drops the Close button is caught by the same check.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPermissionDialog } from './support/permissionHarness.mjs';

async function closeWorks(opts) {
  const ui = await openPermissionDialog(opts);
  try {
    assert.equal(await ui.page.locator('[data-permission-dialog=""]').count(), 1, 'one dialog');
    const close = ui.page.locator('[data-permission-dialog=""]').getByRole('button', { name: /^Close/ }).first();
    if (!(await close.count())) return false;
    // the element at the Close button's centre is the button itself: no overlay covers it
    const box = await close.boundingBox();
    const topIsClose = await ui.page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y)?.closest('button[aria-label^="Close"]'),
      { x: box.x + box.width / 2, y: box.y + box.height / 2 });
    if (!topIsClose) return false;
    await close.click({ timeout: 10000 });
    return (await ui.closed()) === 1;
  } finally { await ui.close(); }
}

test('must-keep: the real dialog has one clickable Close that closes it', async () => {
  assert.equal(await closeWorks(), true);
});

test('must-fail: a ModalDialog copy that drops the Close button is caught', async () => {
  assert.equal(await closeWorks({ plant: { 'ModalDialog.jsx': ['{dismissible && (', '{false && ('] } }), false);
});
