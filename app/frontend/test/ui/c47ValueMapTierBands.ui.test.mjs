// C47-CUJ-B-BUG-13 (REQ-812, REQ-813, REQ-813a): the run value map draws dashed curved tier bands and the 4 tier names on its left axis, top to bottom.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toView, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const SCORES = { 'N01-U01': '7.4', 'N01-U02': '8.1', 'N01-U03': '5.2', 'N01-U04': '6.0', 'N02-U01': '9.0', 'N02-U02': '4.5' };
const SCORED = { ...REVIEW_RESULTS, domains: REVIEW_RESULTS.domains.map((d) => ({ ...d, use_cases: d.use_cases.map((u) => ({ ...u, inspire_score: SCORES[u.No] })) })) };
const entry = (status, verb, amount) => (status === 'none' ? { status, verb: null, amount: null, currency: null } : { status, verb, amount, currency: 'USD' });
const TOTALS = {
  run: { totals: [{ currency: 'USD', amount: 6700000, calculated: 3200000, estimated: 3500000 }], n: 6, n_calculated: 1, n_estimated: 2, n_none: 3, by_verb: [] },
  use_cases: { 'N01-U01': entry('calculated', 'AVOID RISK', 3200000), 'N01-U02': entry('estimated', 'GROW REVENUE', 2400000),
    'N01-U03': entry('estimated', 'REDUCE COST', 1100000), 'N01-U04': entry('none'), 'N02-U01': entry('none'), 'N02-U02': entry('none') },
};
// REQ-569 (77ff9abfd): the map points carry the display id AIx-UCx; the saved ids in this fixture stay Nx-Ux (old sessions still read).
const shown = (no) => no.replace(/^N(\d+)-U(\d+)$/, 'AI$1-UC$2');
function mount(app) {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
  app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: {}, totals: null }));
  app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));
  app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
}
test('C47-B13: value map has 3 dashed wave curves and the tier names Invest, Plan, Explore, Investigate down the left axis', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: SCORED }, '', { mount });
  try {
    const { page } = ui;
    await toView(page, 'Overview');
    const map = page.getByRole('region', { name: 'Value map' });
    await map.locator('[data-map-point]').first().waitFor({ timeout: 15000 });
    const m = await map.evaluate((el) => {
      const svg = el.querySelector('svg[aria-label="go/inspire score against yearly value"]');
      const names = ['Invest', 'Plan', 'Explore', 'Investigate'].map((n) => { const t = [...svg.querySelectorAll('text')].find((x) => x.textContent === n); return t ? { n, y: t.getBoundingClientRect().top } : { n, y: null }; });
      return { curves: svg.querySelectorAll('path[data-tier-curve][stroke-dasharray]').length, names };
    });
    assert.equal(m.curves, 3, 'three dashed tier curves');
    assert.ok(m.names.every((x) => x.y !== null), `tier names present: ${JSON.stringify(m.names)}`);
    for (let i = 1; i < 4; i += 1) assert.ok(m.names[i].y > m.names[i - 1].y, 'names run top to bottom');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
