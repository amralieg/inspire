import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { PLAN, mountWizard, openCard, openWizard, goTo } from './valueWizardSupport.mjs';

test.after(closeBrowser);

test('REQ-1541: a help tip shows its text on screen on focus and on tap, not only as a tooltip or label', async () => {
  const { ui, card, page } = await openCard(mountWizard({ planReply: { plan: PLAN } }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'kinds');
    const tip = dialog.locator('[data-help-tip]').first();
    const said = await tip.getAttribute('aria-label');
    assert.ok(said && said.length > 3);
    assert.equal(await dialog.locator('[data-help-tip-text]').count(), 0, 'closed by default');
    await tip.focus();
    const shown = dialog.locator('[data-help-tip-text]');
    await shown.waitFor({ state: 'visible', timeout: 5000 });
    assert.equal((await shown.innerText()).trim(), said.trim());
    await tip.blur();
    assert.equal(await shown.count(), 0, 'leaving it closes it');
    await tip.click();
    assert.equal(await dialog.locator('[data-help-tip-text]').count(), 1, 'a tap opens it');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
