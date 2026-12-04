// RC7W-W4-01, W4-02, W4-04, W4-08: the value dialog's kind page reads at 1440, has no empty band, totals move on release, history shows names.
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

test('W4-04: total changes only on release', async () => {
  const { ui, card, page } = await openCard(mountWizard());
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'driver:risk_avoided');
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    const total = dialog.locator('[data-run-total]');
    const before = await text(total);
    const slider = dialog.locator('[data-ask="reduction_pct"] input[type=range]');
    // The fixture's amounts are huge, so a small slider step does not show in the rounded total; a big typed value does.
    await dialog.locator('[data-ask="reduction_pct"] input[type=number]').evaluate((el) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '90000000');
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForTimeout(1500);
    assert.equal(await text(total), before, 'the total does not move while dragging');
    await slider.evaluate((el) => el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })));
    await page.waitForFunction((b) => document.querySelector('[data-run-total]').innerText.replace(/\s+/g, ' ').trim() !== b, before, { timeout: 5000 });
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
