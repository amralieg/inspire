import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';

test.after(closeBrowser);

const mount = (app) => {
  app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: [{ plan_id: 'p-9', session_id: '5001', domain: 'Alpha', status: 'done' }, { plan_id: 'p-8', session_id: '5002', domain: 'Beta', status: 'queued' }] }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ runs: [], all: { totals: [] } }));
  app.get('/api/inspire/portfolio', (_req, res) => res.json({ totals: { runs: 2, use_cases: 3 }, sessions: {}, truncated: false, missing: [] }));
};

test('REQ-632: a finished run row on the Runs page has one Download menu: Catalog Excel, Strategy PDF, Strategy PowerPoint; an unfinished run has none', async () => {
  const ui = await openUi('runs', {}, '', { mount });
  try {
    const row = ui.page.locator('[data-run-row="p-9"]');
    await row.waitFor({ timeout: 15000 });
    await row.getByRole('button', { name: /Download run/ }).click();
    const items = await ui.page.getByRole('menuitem').allInnerTexts();
    assert.deepEqual(items.map((t) => t.trim()), ['Catalog · Excel', 'Strategy · PDF', 'Strategy · PowerPoint']);
    assert.equal(await ui.page.locator('[data-run-row="p-8"] [data-run-download]').count(), 0);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
