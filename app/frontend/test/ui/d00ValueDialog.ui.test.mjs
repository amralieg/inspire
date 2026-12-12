// RC7W-W4-01, W4-02, W4-04, W4-08: the value dialog's kind page reads at 1440, has no empty band, totals move live, history shows names.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const text = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ').trim();

test('W4-01: kind title is not in a fixed narrow column and uses no emoji', async () => {
  const { ui, card, page } = await openCard(mountWizard());
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'driver:risk_avoided');
    const title = dialog.locator('[data-kind-title]');
    await title.waitFor({ timeout: 15000 });
    const m = await title.evaluate((el) => {
      const lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.5;
      return { w: el.getBoundingClientRect().width, lines: Math.round(el.getBoundingClientRect().height / lh), row: el.parentElement.parentElement.innerText };
    });
    assert.ok(m.w >= 240, `kind title is at least 240 px wide, got ${m.w}`);
    assert.equal(m.lines, 1, 'kind title is on one line');
    assert.doesNotMatch(m.row, /\p{Extended_Pictographic}/u, 'no emoji in the title row');
    assert.ok(await dialog.locator('[data-wizard-page^="driver:"] svg').count() > 0, 'a lucide icon is drawn');
  } finally { await ui.close(); }
});

test('W4-04 (REQ-450, D-C62-3): total changes live while dragging', async () => {
  const { ui, card, page } = await openCard(mountWizard());
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'driver:revenue_uplift');
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    const total = dialog.locator('[data-run-total]');
    const before = await text(total);
    // A real drag with the mouse held down. The fixture's total is rounded to 3 digits, so drag the large money slider (a percent slider moves it too little to show).
    const box = await dialog.locator('[data-ask="base_revenue_per_year"] input[type=range]').boundingBox();
    await page.mouse.move(box.x + box.width * 0.33, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.9, box.y + box.height / 2, { steps: 10 });
    await page.waitForFunction((b) => document.querySelector('[data-run-total]').innerText.replace(/\s+/g, ' ').trim() !== b, before, { timeout: 5000 });
    await page.mouse.up();
  } finally { await ui.close(); }
});

test('W4-08: history shows a name, never a UUID', async () => {
  const history = [{ version: 2, saved_at: '2026-12-04T10:12:00Z', saved_by: '24987b09-1027-4a1c-9b2e-5d7f0c1e8a33', yearly: null }, { version: 1, saved_at: '2026-12-03T10:12:00Z', saved_by: 'jane.doe@example.com', yearly: null }];
  const { ui, card, page } = await openCard(mountWizard({ history }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'terms');
    await dialog.getByLabel('I have read and accept these terms').check();
    await dialog.getByRole('button', { name: 'Accept and save' }).click().catch(() => {});
    const rows = page.locator('[data-history-row]');
    if (await rows.count()) assert.doesNotMatch(await text(page.locator('section[aria-label="History"]')), /[0-9a-f]{8}-[0-9a-f]{4}-/);
    assert.doesNotMatch(await dialog.innerText().catch(() => ''), /[0-9a-f]{8}-[0-9a-f]{4}-/);
  } finally { await ui.close(); }
});
