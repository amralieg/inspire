// REQ-608 lane 4 (ImplementWizard UI flow findings): fail-first assertions per finding id.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const OWNER = ['owner', 'example.com'].join('@');
const ME = { me: { userName: OWNER, displayName: 'Owner' } };

test('implement#1 B3: a delivery option is one card control with a check mark, no checkbox input', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  try {
    await goToStep(page, 'What to deliver');
    const cards = page.locator('[data-output]');
    await cards.first().waitFor({ timeout: 15000 });
    assert.ok(await cards.count() >= 1);
    assert.equal(await page.locator('[data-output] input[type="checkbox"]').count(), 0, 'no checkbox inside a delivery card');
    const control = page.locator('[data-output-card]:not([disabled])').first();
    await control.waitFor({ timeout: 10000 });
    const was = await control.getAttribute('aria-checked');
    assert.equal(await control.locator('[data-option-check]').count(), was === 'true' ? 1 : 0, 'a check mark shows exactly when picked');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('implement#2 A1/#3 B5/#16 H3: "What people can do" is its own step of icon cards; blurb on its own line', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  try {
    await goToStep(page, 'What to deliver');
    const labels = await page.locator('[data-wizard-header] ol li').allTextContents();
    assert.ok(labels.some((l) => /What people can do/.test(l)), `own step in the bar: ${labels.join(' | ')}`);
    const where = labels.findIndex((l) => /Where it lives/.test(l));
    const feat = labels.findIndex((l) => /What people can do/.test(l));
    assert.ok(feat >= 0 && feat < where, 'the features step comes before Where it lives');
    await goToStep(page, 'What people can do');
    await page.locator('[data-option-card]').first().waitFor({ timeout: 10000 });
    const cards = page.locator('[data-option-card]');
    const n = await cards.count();
    assert.ok(n >= 2 && n <= 3, `icon option cards for edit, decision, alert (per-user access hides some): ${n}`);
    assert.equal(await page.locator('[data-choice="app-options"] input[type="checkbox"]').count(), 0, 'no checkbox rows');
    assert.equal(await cards.evaluateAll((els) => els.filter((e) => e.querySelector('svg')).length), n, 'each card has an icon');
    assert.equal(await page.getByText('What can people do in the App?', { exact: true }).count(), 1, 'one question');
    const lines = await cards.first().evaluate((el) => [...el.querySelectorAll('span.block')].map((s) => s.textContent.trim()));
    assert.ok(lines.length >= 2 && !/\.\s*$/.test(lines[0]), `label and blurb on separate lines: ${JSON.stringify(lines)}`);
    const on = page.locator('[data-option-card][aria-checked="true"]');
    assert.equal(await on.evaluateAll((els) => els.filter((e) => !e.querySelector('[data-option-check]')).length), 0, 'every picked card shows a check mark');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('implement#10 G4: the data-check status sits in the footer row, not absolutely positioned above it', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  try {
    await goToStep(page, 'Data');
    await page.route('**/api/inspire/implement/readiness**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 3000));
      await route.continue();
    });
    await page.getByRole('button', { name: 'Next' }).click();
    const line = page.locator('[data-data-progress]');
    await line.waitFor({ timeout: 10000 });
    assert.notEqual(await line.evaluate((el) => getComputedStyle(el).position), 'absolute');
    await line.waitFor({ state: 'detached', timeout: 30000 });
  } finally { await ui.close(); }
});
