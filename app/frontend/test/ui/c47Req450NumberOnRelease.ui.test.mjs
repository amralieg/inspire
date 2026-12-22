// REQ-450 (Amr: "when change the slider number change AFTER I leave it not while I move it"): the number beside the slider, the kind amount and the running total hold while the pointer is down and change on release.
// Browser test: runs on Databricks CI only, not on the Mac.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { PLAN, goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';
import { FACTOR_PLAN, goTo507, mountReq507 } from './req507Support.mjs';

test.after(closeBrowser);

test('REQ-450: slider number, kind amount and running total stay while dragging and change after release', async () => {
  const { ui, card, page } = await openCard(mountWizard({ previews: [] }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'driver:risk_avoided');
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    const ask = dialog.locator('[data-ask="reduction_pct"]');
    const read = async () => ({ live: await ask.locator('[data-live-value]').innerText(), box: await ask.locator('input[type=number]').inputValue(), amount: await dialog.locator('[data-kind-amount]').innerText(), total: await dialog.locator('[data-run-total]').innerText() });
    const slider = ask.locator('input[type=range]');
    const box = await slider.boundingBox();
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2);
    await page.mouse.down();
    const start = await read();
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2, { steps: 10 });
    await page.waitForTimeout(600);
    assert.deepEqual(await read(), start, 'no displayed number moves while the mouse is down');
    await page.mouse.up();
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    const end = await read();
    assert.notEqual(end.live, start.live, 'the slider number changes after release');
    assert.notEqual(end.box, start.box, 'the number box changes after release');
  } finally { await ui.close(); }
});

async function dragHeld(page, slider, from, to, read) {
  const box = await slider.boundingBox();
  await page.mouse.move(box.x + box.width * from, box.y + box.height / 2);
  await page.mouse.down();
  const start = await read();
  await page.mouse.move(box.x + box.width * to, box.y + box.height / 2, { steps: 10 });
  await page.waitForTimeout(600);
  const held = await read();
  await page.mouse.up();
  await page.waitForTimeout(600);
  return { start, held, end: await read() };
}

test('REQ-450: a market factor slider keeps its percent, amount and total while dragging and changes them after release', async () => {
  const factors = [{ id: 'confidence', label: 'Consumer confidence', why: 'Shoppers spend more.', likely_pct: 4, min_pct: -10, max_pct: 15 }];
  const previews = [];
  const { ui, card, page } = await openCard((app) => {
    app.post('/api/inspire/value/case-plan', (_req, res) => res.json({ plan: { ...PLAN, economic_factors: factors } }));
    app.use('/api/inspire/value/preview', (req, _res, next) => { previews.push(req.body); next(); });
    mountWizard({})(app);
  });
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'factors');
    const first = dialog.locator('[data-factor]').first();
    await first.getByRole('checkbox', { name: /Include/ }).check();
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    await page.waitForTimeout(400);
    const read = async () => ({ pct: await first.locator('[data-factor-pct]').innerText(), total: await dialog.locator('[data-factors-total]').innerText(), asked: previews.length });
    const { start, held, end } = await dragHeld(page, first.getByRole('slider'), 0.2, 0.9, read);
    assert.deepEqual(held, start, 'no number moves and no preview is asked while the mouse is down');
    assert.notEqual(end.pct, start.pct, 'the percent changes after release');
    assert.ok(end.asked > start.asked, 'release asks the preview');
  } finally { await ui.close(); }
});

test('REQ-450: the macro elasticity slider keeps its number and asks the server only after release', async () => {
  const calls = [];
  const { ui, card, page } = await openCard(mountReq507({ calls, puts: [], plan: FACTOR_PLAN }));
  try {
    const dialog = await openWizard(page, card);
    await goTo507(dialog, 'macro:offer');
    await dialog.getByRole('button', { name: 'Use public data' }).click();
    await dialog.locator('[data-macro-source="worldbank"]').click();
    await dialog.getByRole('textbox', { name: 'Country' }).fill('USA');
    await dialog.getByRole('textbox', { name: 'Indicator' }).fill('NE.CON.PRVT.KD.ZG');
    await dialog.getByRole('button', { name: 'Get series' }).click();
    await dialog.locator('[data-wizard-page="macro:factor"]').waitFor({ timeout: 15000 });
    const box = dialog.locator('[data-elasticity]');
    const read = async () => ({ shown: await box.locator('span.tabular-nums').innerText(), asked: calls.filter((c) => c.route === 'macro-series').length });
    const { start, held, end } = await dragHeld(page, box.locator('input[type=range]'), 0.33, 0.9, read);
    assert.deepEqual(held, start, 'the number holds and the server is not asked while the mouse is down');
    assert.notEqual(end.shown, start.shown, 'the number changes after release');
    assert.equal(end.asked, start.asked + 1, 'release asks the server once');
  } finally { await ui.close(); }
});
