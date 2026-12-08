// C47-WALK-B3: at 390x844 the Start page and an open use case detail keep every visible button, tile and card inside the viewport,
// and the Welcome back heading wraps to at most two lines (the old checks only watched scrollWidth, which overflow hidden hides).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, finiteAnimationsDone, openUi, setDark } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { openReview } from './req512Support.mjs';

test.after(closeBrowser);

const W = 390;
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
};
// Every visible button, tile and card under `root` whose right edge is past the viewport.
const outside = (page, root) => page.evaluate(({ sel, width }) => {
  const scope = document.querySelector(sel) || document.body;
  const hits = [];
  for (const el of scope.querySelectorAll('button, [role="button"], [data-stat], [data-metric], [data-run-aside], [data-run-boxes], [data-run], [data-portfolio-card]')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0 || getComputedStyle(el).visibility === 'hidden') continue;
    if (r.right > width + 0.5) hits.push(`${el.tagName.toLowerCase()}"${(el.innerText || '').replace(/\s+/g, ' ').slice(0, 30)}"[${el.getAttribute('aria-label') || el.getAttribute('data-metric') || el.getAttributeNames().filter((n) => n.startsWith('data-')).join(',')}] x=${Math.round(r.left)}..${Math.round(r.right)}`);
  }
  return hits;
}, { sel: root, width: W });

for (const dark of [false, true]) {
  const mode = dark ? 'dark' : 'light';

  test(`C47-WALK-B3 Start at 390px ${mode}: run cards and cost tiles stay inside the viewport, the heading is at most 2 lines`, async () => {
    const ui = await openUi('app', REVIEW_STATE, '', { mount });
    try {
      const { page } = ui;
      await page.setViewportSize({ width: W, height: 844 });
      await setDark(page, dark);
      await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
      await page.locator('[data-run="42"] [data-run-boxes]').waitFor({ timeout: 20000 });
      assert.deepEqual(await outside(page, 'body'), [], 'nothing on Start reaches past x=390');
      const head = await page.locator('h1', { hasText: 'Welcome back' }).evaluate((el) => ({ h: el.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(el).lineHeight) }));
      assert.ok(head.h <= 2 * head.lh + 0.5, `heading height ${head.h} is over 2 lines of ${head.lh}`);
      assert.deepEqual(ui.pageErrors, []);
    } finally { await ui.close(); }
  });

  test(`C47-WALK-B3 use case detail at 390px ${mode}: its panel and action buttons stay inside the viewport`, async () => {
    const { ui, page, list } = await openReview({ width: W, height: 844 });
    try {
      await setDark(page, dark);
      await list.locator('[data-use-case-row]').first().locator('[data-row-name]').click();
      const reader = page.locator('[data-review-reader]');
      await reader.getByRole('button', { name: 'Collapse use case details' }).waitFor({ timeout: 15000 });
      await finiteAnimationsDone(page); // the reader slides in from the end edge
      assert.deepEqual(await outside(page, '[data-review-reader]'), [], 'nothing in the detail reaches past x=390');
      assert.deepEqual(ui.pageErrors, []);
    } finally { await ui.close(); }
  });
}
