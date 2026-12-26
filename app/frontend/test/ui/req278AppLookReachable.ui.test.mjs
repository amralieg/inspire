import test from 'node:test';
import assert from 'node:assert/strict';
import { choicesShown, closeBrowser, goToStep, openFolded, openUi, settleChoices, POLICIED_SOURCE } from './uiSupport.mjs';
import { APP_LOOK_TABS, WHERE_LABEL } from '../../src/lib/implementWizard.js';

const OWNER = ['owner', 'example.com'].join('@');
const DATED = [{ column_name: 'order_id', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'order_date', data_type: 'DATE', ordinal_position: 2 }];

test.after(closeBrowser);

test('REQ-278: every App look tab is reachable on the default path to Where it lives and shows its choice', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' }, columns: DATED, policies: POLICIED_SOURCE });
  const { page } = ui;
  try {
    await goToStep(page, WHERE_LABEL);
    await page.getByText('Finding the Apps Inspire built').waitFor({ state: 'detached' });
    const first = page.getByRole('tab', { name: APP_LOOK_TABS[0].label, exact: true });
    if ((await first.count()) === 0) await openFolded(page, 'App look');
    await first.waitFor();
    const seen = new Set();
    for (const { label } of APP_LOOK_TABS) {
      await page.getByRole('tab', { name: label, exact: true }).click();
      await settleChoices(page);
      for (const { choice } of await choicesShown(page)) seen.add(choice);
    }
    for (const choice of ['app-style', 'app-palette', 'app-theme', 'app-layout']) assert.ok(seen.has(choice), `the App look walk reached ${choice}: ${[...seen].join(', ')}`);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
