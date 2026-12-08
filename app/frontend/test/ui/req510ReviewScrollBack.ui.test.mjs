// REQ-510 / REQ-516: failed value rows grow (reason, Retry) while the auto value run goes on. When the run ends, the open Review row is back in view.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

test('REQ-510: the open row, scrolled out of view during the auto value run, is in view again when the run ends', async () => {
  const ui = await openUi('results', REVIEW_STATE, '', { mount: (app) => { app.post('/api/inspire/value/case-plan', (_req, res) => setTimeout(() => res.status(500).json({ error: 'The plan failed.' }), 3000)); } });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1440, height: 500 });
    const rows = page.locator('[data-use-case-row]');
    await rows.first().waitFor({ timeout: 20000 });
    await rows.first().click({ position: { x: 4, y: 4 } });
    await page.locator('[data-use-case-row][data-open]').waitFor({ timeout: 5000 });
    await page.evaluate(() => {
      const row = document.querySelector('[data-use-case-row][data-open]');
      for (let e = row.parentElement; e; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 1) e.scrollTop = e.scrollHeight;
      window.scrollTo(0, document.documentElement.scrollHeight);
    });
    const inView = () => page.locator('[data-use-case-row][data-open]').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; });
    assert.equal(await inView(), false, 'the open row is scrolled out of view during the run');
    await page.locator('[data-value-retry]').first().waitFor({ timeout: 30000 });
    await page.waitForFunction(() => { const r = document.querySelector('[data-use-case-row][data-open]')?.getBoundingClientRect(); return r && r.top >= 0 && r.bottom <= window.innerHeight; }, null, { timeout: 5000 }).catch(() => {});
    assert.equal(await inView(), true, 'the open row is back in view when the run ends');
  } finally {
    await ui.close();
  }
});
