import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

test('REQ-1627: leaving Match use cases aborts the all=1 runs read', async () => {
  const DRAFT = { path: 'match', businessName: 'Example Co', useCases: [] };
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const ui = await openUi('wizStep', {}, '&step=usecases', {
    mount: (app) => app.get('/api/inspire/sessions', async (req, res) => {
      if (req.query.all === '1') { await gate; res.json({ sessions: [] }); return; }
      res.json({ sessions: [{ session_id: '91', business_name: 'Delta Run' }] });
    }),
    init: (page) => page.addInitScript((d) => {
      window.__WIZ_DRAFT__ = d;
      window.__allRead = null;
      const real = window.fetch.bind(window);
      window.fetch = (url, init = {}) => { if (String(url).includes('all=1')) window.__allRead = init.signal || null; return real(url, init); };
    }, DRAFT),
  });
  try {
    const step = ui.page.locator('[data-wiz-step="usecases"]');
    await step.getByRole('button', { name: /From a previous run/ }).click();
    await until(async () => ui.page.evaluate(() => window.__allRead !== null), 'the all=1 read started with a signal');
    await ui.page.evaluate(() => window.__leaveStep());
    await ui.page.locator('[data-wiz-left]').waitFor({ timeout: 5000 });
    assert.equal(await ui.page.evaluate(() => window.__allRead.aborted), true, 'leaving the step aborts the read');
  } finally { release(); await ui.close(); }
});
