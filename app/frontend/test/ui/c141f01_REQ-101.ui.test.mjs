import test from 'node:test';
import assert from 'node:assert/strict';
import { STUDIO_STATE, built } from './implementFixtures.js';
import { closeBrowser, onStep, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

test('REQ-101: a failed build offers Try again and Change source or scope, which opens the wizard on the data step', async () => {
  const failed = built({ spec_version: 2, status: 'failed', status_message: 'The build run failed: the notebook raised NameError: history_pdf.' });
  const ui = await openUi('implement', { ...STUDIO_STATE, history: [failed, built()] });
  try {
    const banner = ui.page.getByRole('region', { name: 'Build failed' });
    await banner.getByRole('button', { name: 'Try again' }).waitFor();
    await banner.getByRole('button', { name: 'Change source or scope' }).click();
    await onStep(ui.page, 'Data');
    assert.equal(ui.made.jobs.length, 0, 'changing the source or scope sends nothing until the user rebuilds');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
