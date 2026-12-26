import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const OWNER = ['owner', 'example.com'].join('@');
const ME = { me: { userName: OWNER, displayName: 'Owner' } };

test('REQ-345: the data check names what it reads, its seconds count up, and the line clears with the check', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  try {
    await goToStep(page, 'Data');
    await page.route('**/api/inspire/implement/readiness**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 3500));
      await route.continue();
    });
    await page.getByRole('button', { name: 'Next' }).click();
    const line = page.locator('[data-data-progress]');
    await line.waitFor({ timeout: 10000 });
    assert.match((await line.innerText()).trim(), /^Counting the rows the use case reads and checking its columns and filters, \d+ s so far$/);
    await page.waitForFunction(() => /, [1-9]\d* s so far$/.test(document.querySelector('[data-data-progress]')?.textContent || ''), null, { timeout: 8000 });
    assert.equal(await page.getByRole('button', { name: /Checking the data/ }).isDisabled(), true, 'Next stays disabled while the check runs');
    await line.waitFor({ state: 'detached', timeout: 30000 });
    assert.equal(await page.getByRole('button', { name: /Checking the data/ }).count(), 0, 'the checking label clears with the line');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
