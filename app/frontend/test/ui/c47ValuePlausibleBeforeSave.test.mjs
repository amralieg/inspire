// REQ-C47-CUJ-B-BUG-04 (B10 plausibility note before save) is covered here.
// C47-CUJ-B-BUG-04 (REQ-544, REQ-448): a huge money input shows the usual-range note on the kind step and on Terms before anything is saved, and the wizard still goes on.
// Browser test: runs on Databricks CI only, not on the Mac.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

test('REQ-448/544, C47-CUJ-B-BUG-04: a value far above 100K-100M is noted before save, on the money ask and on Terms, without blocking', async () => {
  const puts = [];
  const { ui, card, page } = await openCard(mountWizard({ previews: [], puts }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'driver:revenue_uplift');
    const note = dialog.locator('[data-value-range-note]');
    assert.equal(await note.count(), 0, 'a value inside the range shows no note');
    await dialog.locator('[data-ask="base_revenue_per_year"] input[type=number]').fill('10000000000');
    await note.first().waitFor({ timeout: 15000 });
    assert.match(await note.first().innerText(), /outside the usual 100K-100M range/);
    await goTo(dialog, 'terms');
    await note.first().waitFor({ timeout: 15000 });
    assert.match(await note.first().innerText(), /100K-100M/);
    assert.equal(puts.length, 0, 'nothing is saved yet');
    assert.equal(await dialog.getByRole('button', { name: 'Accept and save' }).count() > 0, true, 'the user can still go on to save');
  } finally { await ui.close(); }
});
