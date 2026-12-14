// REQ-812 (walk800c, fix812b): on a 66-point value map the hover tip is as wide as its text and stays inside the chart, and no two UC tags intersect.
// Fail-first on origin/dev: the tip was sized by a character-count guess (narrower than its text, cut at the right edge) and tags could still collide.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toView, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const DOMAINS = ['Sales', 'Supply', 'Finance', 'Risk', 'People', 'Service'];
const id = (i) => `N${String(Math.floor(i / 11) + 1).padStart(2, '0')}-U${String((i % 11) + 1).padStart(2, '0')}`;
// 66 points: 40 form a dense cluster (scores 7.0 to 7.24, values within 2%), one sits at the top right (score 9.9, the run's largest value).
const rows = Array.from({ length: 66 }, (_, i) => {
  let score = 3 + ((i * 37) % 60) / 10, amount = 20000 + ((i * 7919) % 80) * 1000;
  if (i < 40) { score = 7 + i * 0.006; amount = 500000 + i * 200; }
  if (i === 65) { score = 9.9; amount = 2000000; }
  return { id: id(i), score, amount };
});
const USE_CASES = DOMAINS.map((name, d) => ({ ...REVIEW_RESULTS.domains[0], name, use_cases: rows.slice(d * 11, d * 11 + 11).map((r, k) => ({
  ...REVIEW_RESULTS.domains[0].use_cases[0], No: r.id, id: r.id, Name: `Use case ${d * 11 + k + 1} with a long descriptive name for the tip`, inspire_score: r.score.toFixed(1) })) }));
const RESULTS66 = { ...REVIEW_RESULTS, domains: USE_CASES };
const TOTALS = { run: { totals: [{ currency: 'USD', amount: 9e7, calculated: 9e7, estimated: 0 }], n: 66, n_calculated: 66, n_estimated: 0, n_none: 0, by_verb: [] },
  use_cases: Object.fromEntries(rows.map((r) => [r.id, { status: 'calculated', verb: 'GROW REVENUE', amount: r.amount, currency: 'USD' }])) };
function mount(app) {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
  app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: {}, totals: null }));
  app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));
  app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
}

for (const [width, height] of [[1440, 900], [1280, 800]]) {
  test(`${width}x${height}: the tip of the right-most point fits its text inside the chart and no two tags intersect`, async () => {
    const ui = await openUi('results', { ...REVIEW_STATE, results: RESULTS66 }, '', { mount });
    try {
      const { page } = ui;
      await page.setViewportSize({ width, height });
      await toView(page, 'Overview');
      const map = page.getByRole('region', { name: 'Value map' });
      await map.locator('[data-map-point]').first().waitFor({ timeout: 15000 });
      assert.equal(await map.locator('[data-map-point]').count(), 66);
      // (b) tags: user-space boxes of every label text, pairwise disjoint.
      const boxes = await map.locator('[data-map-label]').evaluateAll((els) => els.map((e) => { const b = e.getBBox(); return [e.dataset.mapLabel, b.x, b.y, b.x + b.width, b.y + b.height]; }));
      assert.equal(boxes.length, 66);
      const clashes = [];
      boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => { if (a[1] < b[3] && b[1] < a[3] && a[2] < b[4] && b[2] < a[4]) clashes.push(`${a[0]}/${b[0]}`); }));
      assert.deepEqual(clashes, [], `tag boxes intersect: ${clashes.join(', ')}`);
      // (a) tip of the point nearest the right edge.
      const xs = await map.locator('[data-map-point]').evaluateAll((els) => els.map((e) => [e.dataset.useCaseNo, Number(e.getAttribute('cx'))]));
      const right = xs.sort((a, b) => b[1] - a[1])[0][0];
      await map.locator(`[data-map-point][data-use-case-no="${right}"]`).focus();
      const tip = await map.locator('svg rect[rx="6"]').first().evaluate((r) => {
        const svg = r.ownerSVGElement, vb = svg.viewBox.baseVal, t = r.parentNode.querySelector('text').getBBox();
        const x = Number(r.getAttribute('x')), w = Number(r.getAttribute('width')), y = Number(r.getAttribute('y')), h = Number(r.getAttribute('height'));
        return { x, y, w, h, textW: t.width, right: x + w, W: vb.width, H: vb.height };
      });
      assert.ok(tip.w >= tip.textW, `tip ${tip.w} is at least as wide as its text ${tip.textW}`);
      assert.ok(tip.x >= 0 && tip.right <= tip.W - 24 && tip.y >= 0 && tip.y + tip.h <= tip.H - 56, `tip inside the plot: ${JSON.stringify(tip)}`);
      assert.deepEqual(ui.pageErrors, []);
    } finally { await ui.close(); }
  });
}
