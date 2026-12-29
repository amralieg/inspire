import test from 'node:test';
import assert from 'node:assert/strict';
import { OWNER } from './implementFixtures.js';
import { POLICIED_SOURCE, closeBrowser, goToStep, openUi, stepsAre } from './uiSupport.mjs';

test.after(closeBrowser);

const WITH_APP = ['1. How to build', '2. What to deliver', '3. Data & results', '4. First run', '5. What people can do', '6. Where it lives', '7. Review & build'];

test('REQ-009: the rendered wizard shows What to deliver and Where it lives as two numbered steps, and asks App placement only on Where it lives', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' }, policies: POLICIED_SOURCE });
  const { page } = ui;
  try {
    await goToStep(page, 'Data');
    await stepsAre(page, WITH_APP);
    await goToStep(page, 'What to deliver');
    await page.getByRole('heading', { name: 'How will people use this use case?' }).waitFor();
    const body = page.locator('[data-wizard-body]');
    assert.equal(await body.getByRole('region', { name: 'App placement' }).count(), 0, 'What to deliver does not ask where the App goes');
    assert.equal(await body.getByText(/Where it lives/).count(), 0, 'What to deliver does not carry the Where it lives line');
    await goToStep(page, 'Where it lives');
    await page.getByRole('region', { name: 'App placement' }).waitFor();
    assert.equal(await page.getByRole('heading', { name: 'How will people use this use case?' }).count(), 0, 'Where it lives does not repeat the delivery question');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
