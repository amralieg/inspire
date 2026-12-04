// REQ-754-c27 (spec_3): a card with a deep value shows formula, inputs, ramp, cost and the low/expected/high range without a Calculate button.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

test('REQ-754: side panel shows deep value without Calculate', async () => {
  const ui = await openUi('deepValue');
  try {
    const panel = ui.page.locator('[data-deep-value]');
    await until(async () => (await panel.count()) === 1, 'the deep value shows');
    const text = await panel.innerText();
    assert.match(text, /tickets_per_year/);
    assert.match(text, /assumption/i);
    assert.match(text, /30,000/);
    assert.match(text, /65,000/);
    assert.match(text, /90,000/);
    assert.equal(await ui.page.locator('[data-value-calculate]').count(), 0);
  } finally { await ui.close(); }
});
