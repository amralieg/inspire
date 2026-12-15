// REQ-812 / REQ-1258 (fix812d): with 42 use cases (a real run's shape) crowded in the top-right, no two UC tag boxes intersect and every tooltip stays inside the chart,
// at 1440x900 and 1280x800. Real DOM boxes, every point hovered with the mouse reset between points (a stale tip cannot pass).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toView, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
let seed = 812;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const N = 42;
const WORDS = ['Predict', 'Forecast', 'Detect', 'Optimise', 'Automate', 'Score', 'Recommend', 'Monitor'];
const TAILS = ['', ' across every regional distribution centre and supplier tier', ' for the highest-value customer segments with seasonal adjustment'];
const ids = Array.from({ length: N }, (_, i) => `N01-U${String(i + 1).padStart(2, '0')}`);
const rows = ids.map((No, i) => ({ ...REVIEW_RESULTS.domains[0].use_cases[0], No, Name: `${WORDS[i % 8]} item ${i + 1}${TAILS[i % 3]}`, inspire_score: (7.9 + rnd() * 1.6).toFixed(1) }));
const RESULTS = { ...REVIEW_RESULTS, domains: [{ domain_name: 'Customer', use_cases: rows.slice(0, 21) }, { domain_name: 'Supply', use_cases: rows.slice(21) }] };
const TOTALS = { run: { totals: [{ currency: 'USD', amount: 1, calculated: 1, estimated: 0 }], n: N, n_calculated: N, n_estimated: 0, n_none: 0, by_verb: [] },
  use_cases: Object.fromEntries(ids.map((id, i) => [id, i % 11 === 10 ? { status: 'none', verb: null, amount: null, currency: null } : { status: 'calculated', verb: 'AVOID RISK', amount: Math.round(300000 + rnd() * 900000), currency: 'USD' }])) };
function mount(app) {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
  app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: {}, totals: null }));
  app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));
  app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
}

for (const [w, h] of [[1440, 900], [1280, 800]]) {
  test(`${w}x${h}: ${N} points, no tag boxes intersect and every tooltip stays inside the chart`, async () => {
    const ui = await openUi('results', { ...REVIEW_STATE, results: RESULTS }, '', { mount });
    try {
      await ui.page.setViewportSize({ width: w, height: h });
      await toView(ui.page, 'Overview');
      const map = ui.page.getByRole('region', { name: 'Value map' });
      await map.locator('[data-map-point]').first().waitFor({ timeout: 15000 });
      assert.equal(await map.locator('[data-map-point]').count(), N);
      const overlaps = await map.evaluate((m) => {
        const t = [...m.querySelectorAll('[data-map-label]')].map((e) => ({ id: e.textContent, r: e.getBoundingClientRect() }));
        const out = [];
        t.forEach((a, i) => t.slice(i + 1).forEach((b) => { if (a.r.left < b.r.right && b.r.left < a.r.right && a.r.top < b.r.bottom && b.r.top < a.r.bottom) out.push(`${a.id}/${b.id}`); }));
        return out;
      });
      assert.deepEqual(overlaps, [], `overlapping tag boxes: ${overlaps.join(' ')}`);
      const points = map.locator('[data-map-point]');
      const outside = [];
      for (let i = 0; i < N; i++) {
        await ui.page.mouse.move(2, 2);
        await points.nth(i).hover({ force: true });
        const o = await map.evaluate((m) => {
          const s = m.querySelector('svg').getBoundingClientRect();
          const g = [...m.querySelectorAll('svg > g')].pop();
          const r = g && g.querySelector('rect') && g.querySelector('text') && g.matches('[pointer-events="none"]') ? [g.querySelector('rect').getBoundingClientRect(), g.querySelector('text').getBoundingClientRect()] : null;
          return r && r.map((b) => Math.max(s.left - b.left, b.right - s.right, s.top - b.top, b.bottom - s.bottom, 0));
        });
        const no = await points.nth(i).getAttribute('data-use-case-no');
        if (!o) outside.push(`${no}: no tooltip`);
        else if (Math.max(...o) > 0.5) outside.push(`${no}: ${Math.round(Math.max(...o))}px outside`);
      }
      assert.deepEqual(outside, [], outside.join('; '));
      assert.deepEqual(ui.pageErrors, []);
    } finally { await ui.close(); }
  });
}
