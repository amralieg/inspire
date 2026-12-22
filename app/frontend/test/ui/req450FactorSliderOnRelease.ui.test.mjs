import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { PLAN, fakeYearly, goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const FACTOR_PLAN = { ...PLAN, economic_factors: [{ id: 'confidence', label: 'Consumer confidence', why: 'w', likely_pct: 4, min_pct: -10, max_pct: 15 }] };
const mount = (previews) => (app) => {
  app.post('/api/inspire/value/case-plan', (_req, res) => res.json({ plan: FACTOR_PLAN }));
  app.post('/api/inspire/value/preview', (req, res) => { previews.push(req.body); res.json({ yearly: fakeYearly(req.body) }); });
  mountWizard({})(app);
};

test('REQ-450: a market factor slider changes its number and asks for a preview only after release', async () => {
  const previews = [];
  const { ui, card, page } = await openCard(mount(previews));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'factors');
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    const section = dialog.locator('[data-factor="confidence"]');
    await section.getByRole('checkbox', { name: 'Include Consumer confidence' }).check();
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    const shown = await section.locator('[data-factor-pct]').innerText();
    const slider = section.getByRole('slider', { name: 'Consumer confidence slider' });
    const box = await slider.boundingBox();
    const before = previews.length;
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.9, box.y + box.height / 2, { steps: 10 });
    await page.waitForTimeout(600);
    assert.equal(previews.length, before, 'nothing asked while the pointer is down');
    assert.equal(await section.locator('[data-factor-pct]').innerText(), shown, 'the number holds while the pointer is down');
    await page.mouse.up();
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    assert.ok(previews.length > before, 'a preview is asked after release');
    assert.notEqual(await section.locator('[data-factor-pct]').innerText(), shown, 'the number changes after release');
  } finally { await ui.close(); }
});
