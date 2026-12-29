import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, expandBuild, openUi } from './uiSupport.mjs';
import { built, STUDIO_STATE } from './implementFixtures.js';

test.after(closeBrowser);

test('REQ-595c: the rendered failed-build card has one Report action and no Report this failure choice', async () => {
  const failed = built({ spec_version: 1, status: 'failed', status_message: 'the Genie build stopped on a step' });
  const ui = await openUi('implement', { ...STUDIO_STATE, history: [failed] });
  const { page } = ui;
  try {
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    await expandBuild(page);
    await page.getByRole('button', { name: 'Try again', exact: true }).waitFor({ timeout: 15000 });
    assert.equal(await page.getByRole('button', { name: /^Report issue$/ }).count(), 1);
    assert.equal(await page.getByText(/Report this failure/).count(), 0);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
