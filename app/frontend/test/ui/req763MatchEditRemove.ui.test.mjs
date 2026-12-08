// REQ-763: in the Match wizard the user edits, removes and adds use cases in the list before matching; the draft that launches carries the edited list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const draftOf = async (page) => JSON.parse(await page.locator('output[aria-label="Wizard draft"]').innerText());
const DRAFT = { path: 'match', businessName: 'Example Co', useCases: [] };

test('REQ-763: editing a line, removing a line and adding a line changes the use case list the draft carries', async () => {
  const ui = await openUi('wizStep', {}, '&step=usecases', { init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, DRAFT) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="usecases"]');
    await step.waitFor({ timeout: 15000 });
    const box = step.getByRole('textbox', { name: 'Your use cases' });
    await box.fill('Forecast weekly demand: Predict units\nReduce customer churn\nRoute vans: Shorter routes');
    await step.getByText('3 use cases read').waitFor({ timeout: 5000 });
    await box.fill('Forecast weekly demand: Predict units\nScore supplier risk: Rate late deliveries');
    await step.getByText('2 use cases read').waitFor({ timeout: 5000 });
    let draft = await draftOf(page);
    assert.deepEqual(draft.useCases, [
      { input_no: 1, name: 'Forecast weekly demand', description: 'Predict units' },
      { input_no: 2, name: 'Score supplier risk', description: 'Rate late deliveries' },
    ], 'the edited line replaced the old one and the removed line is gone');
    await box.fill(`${await box.inputValue()}\nPlan staff rosters`);
    await step.getByText('3 use cases read').waitFor({ timeout: 5000 });
    draft = await draftOf(page);
    assert.deepEqual(draft.useCases.map((u) => u.name), ['Forecast weekly demand', 'Score supplier risk', 'Plan staff rosters']);
    await until(async () => (await page.locator('output[aria-label="Step ready"]').innerText()) === 'yes', 'ready with the edited list');
  } finally { await ui.close(); }
});
