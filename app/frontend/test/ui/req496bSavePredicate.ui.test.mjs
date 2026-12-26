// REQ-496b: the value dialog Save step fits with no body scroll and tick, Accept and save, Close in view. The live-content proof is fx102SaveNoScroll.ui.test.mjs;
// this file holds the planted must-fail for the predicate it uses, plus a must-keep on the real dialog's Save step at 1280x800.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { PLAN, goTo, mountWizard, openCard, fakeYearly } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const yearly = { verb: 'REDUCE COST', period: 'Per Year', estimated: true, entries: [{ kind: 'money', unit: 'USD', amount: 777000 }], total: { unit: 'USD', amount: 777000 } };
const SAVED = { version: 1, saved_at: '2026-11-20T10:00:00Z', saved_by: 'amr@example.com', yearly, answers: { currency: 'USD', attribution_pct: 100, drivers: {} } };
const fits = (page) => page.evaluate(() => {
  const body = document.querySelector('[data-wizard-body]');
  return Boolean(body) && body.scrollHeight <= body.clientHeight + 1;
});

test('REQ-496b must-fail: a planted body taller than its box is caught as not fitting', async () => {
  const ui = await openUi('results', {});
  try {
    await ui.page.setContent('<div data-wizard-body style="height:100px;overflow:auto"><div style="height:400px"></div></div>');
    assert.equal(await fits(ui.page), false);
    await ui.page.setContent('<div data-wizard-body style="height:100px;overflow:auto"><div style="height:50px"></div></div>');
    assert.equal(await fits(ui.page), true);
  } finally { await ui.close(); }
});

test('REQ-496b must-keep: the real Save step fits at 1280x800 with Accept and save in view', async () => {
  const mount = (app) => {
    app.post('/api/inspire/value/preview', (req, res) => res.json({ yearly: { ...fakeYearly(req.body), confidence: 'Medium' } }));
    mountWizard({ planReply: { plan: PLAN }, saved: SAVED })(app);
  };
  const { ui, card, page } = await openCard(mount);
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await card.getByRole('button', { name: 'Edit value' }).click();
    await page.getByRole('button', { name: 'Recalculate' }).click();
    const dialog = page.getByRole('dialog', { name: /^Calculating Value at Stake for / });
    await dialog.waitFor();
    await goTo(dialog, 'terms');
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    assert.equal(await fits(page), true);
    const inView = await page.evaluate(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => x.textContent.trim() === 'Accept and save'); const r = b?.getBoundingClientRect(); return Boolean(r && r.bottom <= innerHeight); });
    assert.equal(inView, true);
  } finally { await ui.close(); }
});
