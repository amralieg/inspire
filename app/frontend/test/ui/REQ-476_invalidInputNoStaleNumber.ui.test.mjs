import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const text = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ').trim();

test('REQ-476: an invalid typed input shows no stale number by the input or in the totals, and a valid one brings them back', async () => {
  const { ui, card, page } = await openCard(mountWizard({ previews: [] }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'driver:risk_avoided');
    const ask = dialog.locator('[data-ask="reduction_pct"]');
    const box = ask.locator('input[type=number]');
    await box.waitFor();
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    assert.match(await text(dialog.locator('[data-run-total]')), /\$/);
    await box.fill('150');
    assert.equal(await box.getAttribute('aria-invalid'), 'true');
    assert.equal(await text(ask.locator('[data-live-value]')), 'Not set');
    assert.match(await text(dialog.locator('[data-run-total]')), /Not set/);
    assert.doesNotMatch(await text(dialog.locator('[data-kind-amount]')), /\$\s?\d/);
    await box.fill('30');
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    assert.match(await text(ask.locator('[data-live-value]')), /^30\b/);
    assert.match(await text(dialog.locator('[data-run-total]')), /\$/);
  } finally { await ui.close(); }
});
