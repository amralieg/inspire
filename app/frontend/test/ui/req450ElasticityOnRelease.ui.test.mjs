import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openCard, openWizard } from './valueWizardSupport.mjs';
import { FACTOR_PLAN, goTo507, mountReq507 } from './req507Support.mjs';

test.after(closeBrowser);

test('REQ-450: the elasticity slider asks the server only after release', async () => {
  const calls = [];
  const { ui, card, page } = await openCard(mountReq507({ calls, puts: [], plan: FACTOR_PLAN }));
  try {
    const dialog = await openWizard(page, card);
    await goTo507(dialog, 'macro:offer');
    await dialog.getByRole('button', { name: 'Use public data' }).click();
    await dialog.locator('[data-wizard-page="macro:series"]').waitFor();
    await dialog.locator('[data-macro-source="worldbank"]').click();
    await dialog.getByRole('textbox', { name: 'Country' }).fill('USA');
    await dialog.getByRole('textbox', { name: 'Indicator' }).fill('NE.CON.PRVT.KD.ZG');
    await dialog.getByRole('button', { name: 'Get series' }).click();
    await dialog.locator('[data-wizard-page="macro:factor"]').waitFor({ timeout: 15000 });
    const slider = dialog.locator('[data-elasticity] input[type=range]');
    const box = await slider.boundingBox();
    const asked = () => calls.filter((c) => c.route === 'macro-series' && c.query.elasticity !== '1').length;
    const before = asked();
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2, { steps: 10 });
    await page.waitForTimeout(600);
    assert.equal(asked(), before, 'nothing asked while the pointer is down');
    assert.equal(await dialog.locator('[data-elasticity] .tabular-nums').innerText(), '1', 'the number holds while the pointer is down');
    await page.mouse.up();
    for (let i = 0; i < 50 && asked() === before; i += 1) await page.waitForTimeout(100);
    assert.ok(asked() > before, 'the server is asked after release');
  } finally { await ui.close(); }
});
