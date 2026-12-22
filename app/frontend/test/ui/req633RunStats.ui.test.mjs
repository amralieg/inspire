import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';

test.after(closeBrowser);

const mount = (app) => {
  app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: [{ plan_id: 'p-9', session_id: '5001', domain: 'Alpha', status: 'done' }, { plan_id: 'p-8', session_id: '5002', domain: 'Beta', status: 'deferred' }] }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ runs: [], all: { totals: [] } }));
  app.get('/api/inspire/portfolio', (_req, res) => res.json({ totals: { runs: 2, use_cases: 15 }, sessions: { 5001: { use_cases: 12, docs: 0, mvps_live: 3 }, 5002: { use_cases: 1, docs: 0, mvps_live: 0 } }, truncated: false, missing: [] }));
};

test('REQ-633: each Runs row shows its status and its stats: use cases and live MVPs', async () => {
  const ui = await openUi('runs', {}, '', { mount });
  try {
    const done = ui.page.locator('[data-run-row="p-9"]');
    await done.waitFor({ timeout: 15000 });
    await ui.page.waitForFunction(() => /12 use cases · 3 MVPs live/.test(document.querySelector('[data-run-row="p-9"]')?.innerText || ''), null, { timeout: 10000 });
    assert.match(await done.innerText(), /Done/);
    assert.match(await done.locator('[data-run-stats]').innerText(), /^12 use cases · 3 MVPs live$/);
    await ui.page.locator('[data-runs-tab="deferred"]').click();
    const deferred = ui.page.locator('[data-run-row="p-8"]');
    await deferred.waitFor({ timeout: 10000 });
    assert.match(await deferred.innerText(), /Deferred/);
    assert.match(await deferred.locator('[data-run-stats]').innerText(), /^1 use case · 0 MVPs live$/);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
