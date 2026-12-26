// REQ-766 (spec_2): in the Match use-case step a typed phrase no use case covers shows "Not used yet: <phrase>"; Add as use case adds it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const DRAFT = { path: 'match', businessName: 'Example Co', useCases: [] };
const open = () => openUi('wizStep', {}, '&step=usecases', { init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, DRAFT) });

test('REQ-766: a phrase no use case covers is listed as Not used yet and Add as use case adds it', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="usecases"]');
    await step.getByRole('textbox', { name: 'Your use cases' }).fill('Predict late deliveries, weekly to the ops lead\nFlag repeat refunds');
    await step.getByText('2 use cases read').waitFor({ timeout: 5000 });
    const row = step.getByText('Not used yet: weekly to the ops lead');
    await row.waitFor({ timeout: 5000 });
    assert.equal(await step.locator('[data-not-used]').count(), 1);
    await step.getByRole('button', { name: 'Add as use case' }).click();
    await step.getByText('3 use cases read').waitFor({ timeout: 5000 });
    await until(async () => (await step.locator('[data-not-used]').count()) === 0, 'the row is gone');
    const draft = JSON.parse(await page.locator('output[aria-label="Wizard draft"]').innerText());
    assert.ok(draft.useCases.some((u) => u.name === 'weekly to the ops lead'));
  } finally { await ui.close(); }
});

// REQ-766 (cibrr3): the draft is written in the same batch as the edit, so the moment the page reads "3 use cases" the draft holds 3.
test('REQ-766: the wizard draft holds the added use case the moment the page shows it, for Add as use case and for typing', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="usecases"]');
    const draftCount = async () => JSON.parse(await page.locator('output[aria-label="Wizard draft"]').innerText()).useCases.length;
    await step.getByRole('textbox', { name: 'Your use cases' }).fill('Predict late deliveries, weekly to the ops lead\nFlag repeat refunds');
    await step.getByText('2 use cases read').waitFor({ timeout: 5000 });
    await step.getByRole('button', { name: 'Add as use case' }).click();
    await step.getByText('3 use cases read').waitFor({ timeout: 5000 });
    assert.equal(await draftCount(), 3);
    await step.getByRole('textbox', { name: 'Your use cases' }).fill('One\nTwo\nThree\nFour');
    await step.getByText('4 use cases read').waitFor({ timeout: 5000 });
    assert.equal(await draftCount(), 4);
  } finally { await ui.close(); }
});
