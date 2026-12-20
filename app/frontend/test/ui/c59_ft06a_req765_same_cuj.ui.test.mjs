// REQ-765 (c59 ft06a): the Match Results page is the same page and CUJ as Discover (same regions and controls), lists only the use cases the
// user passed, and names the score "go/inspire match score" (0-10) (REQ-628 renames Inspire to go/inspire in visible text).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mount = (app) => app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
const mapUcs = (fn) => { let i = 0; return { ...REVIEW_RESULTS, domains: REVIEW_RESULTS.domains.map((d) => ({ ...d, use_cases: d.use_cases.map((u) => fn(u, i++)) })) }; };

async function shape(results) {
  const ui = await openUi('results', { ...REVIEW_STATE, results }, '', { mount });
  const { page } = ui;
  const list = page.getByRole('region', { name: 'Use case list' });
  await list.locator('[data-use-case-row]').first().waitFor({ timeout: 20000 });
  // The background value run starts on its own after load; compare the page once it has finished (Dismiss, not Stop), never mid-run.
  await page.waitForFunction(() => ![...document.querySelectorAll('[data-value-bg] button')].some((b) => b.textContent.trim() === 'Stop'), null, { timeout: 30000 });
  const out = {
    rows: await list.locator('[data-use-case-row]').count(),
    regions: (await page.locator('[role="region"]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || ''))).sort(),
    buttons: (await page.getByRole('button').evaluateAll((els) => els.map((e) => (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\d+/g, '#')))).sort(),
    scores: await list.locator('[data-score-box]').allInnerTexts(),
  };
  await ui.close();
  return out;
}

test('REQ-765: Match Results is the same page and CUJ as Discover, with the exact passed use cases and "Inspire match score" 0-10', async () => {
  const match = await shape(mapUcs((u, i) => ({ ...u, inspire_match_score: [7, 0, 10, 3, 5, 9][i % 6] })));
  const discover = await shape(mapUcs((u, i) => ({ ...u, inspire_score: 5 + i / 2 })));
  assert.equal(match.rows, discover.rows, 'exactly the passed use cases, as many rows as the same list under Discover');
  assert.deepEqual(match.regions, discover.regions, 'same page regions as Discover');
  assert.deepEqual(match.buttons, discover.buttons, 'same controls (same CUJ) as Discover');
  assert.ok(match.scores.length > 0);
  for (const t of match.scores) { assert.match(t, /(go\/)?inspire match score/i); assert.match(t, /out of 10/i); }
});
