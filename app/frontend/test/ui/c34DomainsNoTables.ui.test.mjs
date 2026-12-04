// c34_dom3 (REQ-766, RC7W-D2-03): with no readable table in the scope the Domains step says so and points back to Data, instead of
// "The domains could not be proposed. Try again." (a retry cannot help), sends no request and stays not ready. Written first, fails on b4534f81c.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

test('RC7W-D2-03: the Domains step with 0 tables shows the scope message, not the proposal error', async () => {
  const asked = [];
  const ui = await openUi('wizStep', {}, '&step=domains', { init: async (page) => {
    await page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { path: 'discover', businessName: 'Example Co', tables: [], domains: [] });
    await page.route('**/api/inspire/domains/propose', (route) => { asked.push(route.request().url()); return route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"no"}' }); });
  } });
  try {
    const step = ui.page.locator('[data-wiz-step="domains"]');
    await step.waitFor({ timeout: 15000 });
    await until(async () => /No readable tables picked/.test(await step.innerText()), 'the scope message shows');
    const said = await step.innerText();
    assert.match(said, /go back to Data/);
    assert.doesNotMatch(said, /could not be proposed|Try again/);
    assert.equal(asked.length, 0, 'no proposal is asked for 0 tables');
    assert.equal(await ui.page.locator('output[aria-label="Step ready"]').innerText(), 'no');
  } finally { await ui.close(); }
});
