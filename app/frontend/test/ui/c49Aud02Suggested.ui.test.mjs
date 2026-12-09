// REQ-AUD-02: the runs of the top domains are suggested visibly: the top 3 ranked runs carry a "start here" mark (the same 3 "Select recommended" ticks).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { DOMAINS, HUBS } from './d5RunPlannerFixtures.mjs';

test.after(closeBrowser);

test('REQ-AUD-02: T-AUD02-01: exactly the first 3 of 6 ranked runs are marked as top-domain suggestions', async () => {
  const ui = await openUi('wizStep', {}, '&step=runsPlan', { init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { path: 'discover', domains: DOMAINS, hubs: HUBS }) });
  try {
    const rows = ui.page.locator('[data-wiz-step="runsPlan"] [data-run-row]');
    await rows.first().waitFor({ timeout: 15000 });
    const marks = await rows.evaluateAll((els) => els.map((el) => Boolean(el.querySelector('[data-run-recommended]'))));
    assert.deepEqual(marks, [true, true, true, false, false, false]);
  } finally { await ui.close(); }
});
