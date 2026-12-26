import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNowDefaultsText } from '../../src/lib/implementWizard.js';
import { closeBrowser, goToStep, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const ME = { me: { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' } };
const labelsOf = async (page) => (await page.locator('[data-wizard-header] ol li').allTextContents()).map((l) => l.replace(/^\d+\. /, '').trim());

test('REQ-344: the early Build button (data-build-now) renders the defaults line right above it, naming exactly the steps between this one and Review & build', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  try {
    await goToStep(page, 'Data');
    const button = page.locator('[data-build-now]');
    await button.waitFor({ timeout: 15000 });
    const labels = await labelsOf(page);
    const here = labels.indexOf((await page.locator('[data-wizard-header] [aria-current="step"]').innerText()).replace(/^\d+\. /, '').trim());
    assert.ok(here > 1, labels.join(' | '));
    const skipped = labels.slice(here + 1, labels.length - 1);
    assert.ok(skipped.length > 0, labels.join(' | '));
    assert.equal(await page.locator('[data-build-defaults]').count(), 1);
    assert.equal((await page.locator('[data-build-defaults]').innerText()).trim(), buildNowDefaultsText(skipped));
    const order = await page.evaluate(() => {
      const line = document.querySelector('[data-build-defaults]');
      return Boolean(line.compareDocumentPosition(document.querySelector('[data-build-now]')) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    assert.equal(order, true, 'the line comes before the button, so it is read before the submit');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
