// REQ-782 / REQ-773: the "Your adjustments" rows show on the story parameters page as read-only signed values with an owner box;
// a record saved before the upgrade (no adjustments) shows none and loads without error (REQ-UPG-01).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { PLAN, fakeYearly, goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const driver = PLAN.drivers[0];
const ADJ = [
  { id: 'a1', name: 'New branch network', how: 'pct', dir: 'up', value: 10, to: 'total', why: 'Six branches open in Q2' },
  { id: 'a2', name: 'Lost contract', how: 'amt', dir: 'down', value: 5000, to: driver.id, why: '' },
];
const entry = (adjustments) => ({ version: 3, answers: { shape: 2, currency: 'USD', attribution_pct: 100, drivers: { [driver.id]: { on: true, inputs: {} } }, calculated: true, ...(adjustments ? { adjustments } : {}) }, yearly: fakeYearly({ plan: PLAN, answers: {} }, { calculated: true }), saved_at: '2026-11-20T10:42:00Z', saved_by: 'sara@example.com', stale: false });

test('WZ6-G: adjustment rows on the story parameters page are signed text with an owner input, never a number input', async () => {
  const { ui, card, page } = await openCard(mountWizard({ saved: entry(ADJ) }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'story:params');
    assert.equal((await dialog.locator('[data-param="adj:a1"] [data-param-adjustment]').innerText()).trim(), '+10%');
    assert.match(await dialog.locator('[data-param="adj:a2"]').innerText(), /−\$5/);
    for (const [id, name] of [['a1', 'New branch network'], ['a2', 'Lost contract']]) {
      const row = dialog.locator(`[data-param="adj:${id}"]`);
      assert.equal(await row.locator('input[type="number"]').count(), 0, id);
      assert.equal(await row.getByRole('textbox', { name: `Owner of ${name}` }).count(), 1, id);
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('WZ6-G: a record saved without adjustments shows no adjustment rows and no page error', async () => {
  const { ui, card, page } = await openCard(mountWizard({ saved: entry(null) }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'story:params');
    assert.equal(await dialog.locator('[data-param^="adj:"]').count(), 0);
    assert.ok(await dialog.locator('[data-param]').count() > 0);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
