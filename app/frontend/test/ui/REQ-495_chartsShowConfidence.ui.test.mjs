import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

test('REQ-495: the value graphs on the story page and on a kind page show the confidence the user picked', async () => {
  const { ui, card, page } = await openCard(mountWizard({ previews: [] }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'driver:risk_avoided');
    const kindCharts = dialog.locator('[data-value-charts]');
    await kindCharts.first().waitFor({ timeout: 15000 });
    assert.equal(await kindCharts.first().locator('[data-confidence-visual]').count(), 0, 'no confidence is drawn before one is picked');
    await goTo(dialog, 'economics:ramp');
    await dialog.getByRole('radiogroup', { name: 'How confident are you in this value?' }).getByLabel('High').check();
    await goTo(dialog, 'story:draft');
    const charts = dialog.locator('[data-value-charts]').first();
    await charts.waitFor({ timeout: 15000 });
    assert.ok(await charts.locator('[data-chart-kind]').count() > 0, 'the story page draws the calculation graphs');
    const meter = charts.locator('[data-confidence-visual]');
    assert.equal(await meter.getAttribute('data-confidence-level'), 'high');
    assert.equal(await meter.locator('[data-confidence-step][data-on]').count(), 3);
    assert.match(await meter.innerText(), /high confidence/i);
  } finally { await ui.close(); }
});
