import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

test('REQ-646: the demo-data Schema name label wears the shared Unity Catalog schema icon', async () => {
  const ui = await openUi('generate', {});
  try {
    const label = ui.page.locator('label[for="demo-schema"]');
    await label.waitFor({ timeout: 20000 });
    assert.equal(await label.locator('svg[data-uc-icon="schema"]').count(), 1);
    assert.equal(await label.locator('svg:not([data-uc-icon])').count(), 0);
  } finally {
    await ui.close();
  }
});
