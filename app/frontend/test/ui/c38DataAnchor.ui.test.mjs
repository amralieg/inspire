// RC7W-W4-03 (T-VAL-01): the likely-value AI anchor shows on the Data step and the case plan is asked when the Data step opens, not after Next.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { PLAN, mountWizard, openCard, openWizard, sleep } from './valueWizardSupport.mjs';

test.after(closeBrowser);

test('RC7W-W4-03: the Data step shows the likely-value anchor and the plan request is sent before Next', async () => {
  const plans = [];
  const plan = { ...PLAN, likely_value: { amount: 250000, currency: 'USD', reason: 'fits the volume' } };
  const { ui, card, page } = await openCard(mountWizard({ plans, planReply: { plan } }));
  try {
    const dialog = await openWizard(page, card);
    await dialog.locator('[data-wizard-page="data"]').waitFor({ timeout: 15000 });
    await dialog.locator('[data-likely-value]').waitFor({ timeout: 15000 });
    assert.match(await dialog.locator('[data-wizard-page="data"] [data-likely-value]').innerText(), /Likely value \(AI\)/);
    assert.ok(plans.length >= 1, 'the plan request was sent before Next was pressed');
    await sleep(300);
    assert.equal(await dialog.locator('[data-wizard-page="data"]').count(), 1, 'still on the Data step');
  } finally { await ui.close(); }
});
