import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { PLAN, fakeYearly, goTo, mountWizard, openCard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const LONG_REASON = 'The drivers are plausible for a volume plan and every input is an estimate the owner can change before saving the value. '.repeat(6);
const PLAN_LONG = { ...PLAN, review: { approved: true, model: 'databricks-claude-opus-4-5', reason: LONG_REASON } };
const mountLong = (app) => {
  app.post('/api/inspire/value/preview', (req, res) => res.json({ yearly: { ...fakeYearly(req.body), confidence: 'Medium' } }));
  mountWizard({ planReply: { plan: PLAN_LONG } })(app);
};

for (const [width, height] of [[1280, 800], [1440, 900]]) {
  test(`REQ-496b-r: Save step with a long review note has no body scroll at ${width}x${height} and the tick and Accept and save stay in view`, async () => {
    const { ui, card, page } = await openCard(mountLong);
    try {
      await page.setViewportSize({ width, height });
      await card.getByRole('button', { name: 'Edit value' }).click();
      await page.getByRole('button', { name: 'Recalculate' }).click();
      const dialog = page.getByRole('dialog', { name: /^Calculating Value at Stake for / });
      await dialog.waitFor();
      await goTo(dialog, 'terms');
      await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
      await dialog.locator('[data-value-review]').waitFor({ timeout: 15000 });
      const m = await page.evaluate(() => {
        const dlg = document.querySelector('[role=dialog]');
        const body = dlg.querySelector('[data-wizard-body]');
        const inView = (el) => { const r = el?.getBoundingClientRect(); return Boolean(r && r.top >= 0 && r.bottom <= window.innerHeight); };
        const tick = dlg.querySelector('input[data-value-accept]');
        const save = [...dlg.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Accept and save');
        return { scroll: body.scrollHeight, client: body.clientHeight, tick: inView(tick), save: inView(save) };
      });
      assert.ok(m.scroll <= m.client + 1, `Save step body scrolls: ${m.scroll} > ${m.client}`);
      assert.equal(m.tick, true, 'tick in view');
      assert.equal(m.save, true, 'Accept and save in view');
    } finally { await ui.close(); }
  });
}
