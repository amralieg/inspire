import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openFolded, openUi } from './uiSupport.mjs';
import { OWNER, built } from './implementFixtures.js';

test.after(closeBrowser);

const CHANGE = (page) => page.getByRole('button', { name: 'Change who sees which rows in the App', exact: true });

test('REQ-418: Add/Remove/Vibe on a built App holds the per-user choice under closed Advanced settings, with no policied source', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' }, history: [built()] });
  const { page } = ui;
  try {
    await goToStep(page, 'Data');
    await goToStep(page, 'What to build');
    await goToStep(page, 'App placement');
    await page.getByText('Finding the Apps Inspire built').waitFor({ state: 'detached' });
    await openFolded(page, 'Who sees which rows');
    const radios = page.getByRole('region', { name: 'App access' }).getByRole('radio', { name: /^Sensitive data/ });
    assert.equal(await CHANGE(page).count(), 1, 'the identity choice is an Advanced settings button');
    assert.equal(await radios.count(), 0, 'closed until opened');
    await goToStep(page, 'App access');
    assert.equal(await radios.count(), 1, 'per-user is offered once Advanced is opened');
  } finally {
    await ui.close();
  }
});

test('REQ-418: the first build of a source with no row filter or column mask has no identity choice and no Advanced button for it', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' } });
  const { page } = ui;
  try {
    await goToStep(page, 'Data');
    await goToStep(page, 'What to build');
    await goToStep(page, 'App placement');
    await page.getByText('Finding the Apps Inspire built').waitFor({ state: 'detached' });
    assert.equal(await CHANGE(page).count(), 0);
    assert.equal(await page.getByRole('region', { name: 'App access' }).count(), 0);
  } finally {
    await ui.close();
  }
});
