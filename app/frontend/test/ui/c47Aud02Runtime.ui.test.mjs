// REQ-AUD-02: suggested runs show how quick they finish.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { DOMAINS, HUBS } from './d5RunPlannerFixtures.mjs';

test.after(closeBrowser);

test('T-AUD02-02: each run row shows its time estimate and the recommended set total is shown once', async () => {
  const ui = await openUi('wizStep', {}, '&step=runsPlan', { init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { path: 'discover', domains: DOMAINS, hubs: HUBS }) });
  try {
    const rows = ui.page.locator('[data-wiz-step="runsPlan"] [data-run-row]');
    await rows.first().waitFor({ timeout: 15000 });
    const est = await rows.evaluateAll((els) => els.map((el) => el.querySelector('[data-run-estimate]')?.textContent || ''));
    assert.equal(est.length, 6);
    for (const e of est) assert.match(e, /^about \d+ min|^about \d+ h/);
    assert.equal(await ui.page.locator('[data-runs-total-estimate]').count(), 1);
    assert.match(await ui.page.locator('[data-runs-total-estimate]').innerText(), /about \d+/);
  } finally { await ui.close(); }
});
