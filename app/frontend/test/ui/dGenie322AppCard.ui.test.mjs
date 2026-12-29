import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const OWNER = ['owner', 'example.com'].join('@');
const DATED = [{ column_name: 'order_id', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'order_date', data_type: 'DATE', ordinal_position: 2 }];

test('D-GENIE322: the App card says the Genie Agent answers Ask, and the Genie Agent is built with it as one fixed card (REQ-514 supersedes the untick)', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' }, columns: DATED });
  const { page } = ui;
  try {
    await goToStep(page, 'Data');
    await goToStep(page, 'What to build');
    assert.match(await page.locator('[data-output="app"]').innerText(), /Genie Agent that answers Ask/);
    assert.equal(await page.locator('[data-output="genie_space"]').count(), 0, 'REQ-514: the App is one fixed card with its Genie Agent, so there is no separate Genie Agent tick');
  } finally {
    await ui.close();
  }
});
