import test from 'node:test';
import assert from 'node:assert/strict';
import { OWNER } from './implementFixtures.js';
import { POLICIED_SOURCE, closeBrowser, goToStep } from './uiSupport.mjs';
import { openUi } from './uiSupport.mjs';

test.after(closeBrowser);

test('D-aws-04: with Genie Code on, the Build wizard has a click path to generate the Genie Code notebook', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' }, policies: POLICIED_SOURCE });
  const { page } = ui;
  try {
    await goToStep(page, 'Data');
    await page.locator('[data-notebook-only]').click();
    await page.getByRole('button', { name: 'Generate notebook' }).waitFor({ timeout: 10000 });
    assert.equal(await page.locator('[data-notebook-only]').count(), 0, 'the notebook route replaces the MVP button');
  } finally {
    await ui.close();
  }
});
