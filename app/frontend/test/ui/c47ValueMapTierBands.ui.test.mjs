// C47-CUJ-B-BUG-13/14 (REQ-812, REQ-813, REQ-813a, REQ-814, REQ-815): the run value map draws dashed curved tier bands and the 4 tier names along its top edge, each in its own band from the top-right corner.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toView, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { TIERS, TIER_PW, TIER_RADII, tierOf } from '../../../shared/useCaseTier.mjs';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
// REQ-812: ten use cases spread over all four tiers (score, value a year).
const DATA = [[9, 9e6], [8.5, 6e6], [7, 5e6], [6.5, 3e6], [5, 4e6], [5.5, 1.5e6], [3, 2e6], [2, 0.5e6], [4, 0.4e6], [8, 1e6]];
const NO = (i) => `N01-U${String(i + 1).padStart(2, '0')}`;
const uc = (i) => ({ No: NO(i), Name: `Case ${i + 1}`, Statement: 'Statement', Solution: 'Solution', 'Business Value': 'Pays back', 'Tables Involved': 'main.s.orders', Priority: 'High', Quality: 'Medium', inspire_score: String(DATA[i][0]) });
const RESULTS = { discovery_type: 'Deep', title: 'Acme Use Cases Catalog', domains: [{ domain_name: 'Customer', use_cases: DATA.map((_, i) => uc(i)) }], delivery_order: [] };
const entry = (amount) => ({ status: 'estimated', verb: 'GROW REVENUE', amount, currency: 'USD' });
const TOTALS = { run: { totals: [{ currency: 'USD', amount: 1, calculated: 0, estimated: 1 }], n: 10, n_calculated: 0, n_estimated: 10, n_none: 0, by_verb: [] }, use_cases: Object.fromEntries(DATA.map((d, i) => [NO(i), entry(d[1])])) };
const FACTS = DATA.map((d, i) => ({ id: NO(i), score: d[0], priority: null, feasibility: null, amount: d[1] }));
function mount(app) {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
  app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: {}, totals: null }));
  app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));
  app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
}
test('C47-B13: value map has 3 dashed wave curves and the tier names Invest, Plan, Explore, Investigate along the top edge from the right', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: RESULTS }, '', { mount });
  try {
    const { page } = ui;
    await toView(page, 'Value Map');
    const map = page.getByRole('region', { name: 'Value map' });
    await map.locator('[data-map-point]').first().waitFor({ timeout: 15000 });
    const m = await map.evaluate((el) => {
      const svg = el.querySelector('svg[aria-label="go/inspire score against yearly value"]');
      const names = ['Invest', 'Plan', 'Explore', 'Investigate'].map((n) => { const t = [...svg.querySelectorAll('text')].find((x) => x.textContent === n); return t ? { n, y: t.getBoundingClientRect().top, x: t.getBoundingClientRect().left } : { n, y: null, x: null }; });
      return { curves: svg.querySelectorAll('path[data-tier-curve][stroke-dasharray]').length, names };
    });
    assert.equal(m.curves, 3, 'three dashed tier curves');
    assert.ok(m.names.every((x) => x.y !== null), `tier names present: ${JSON.stringify(m.names)}`);
    for (let i = 1; i < 4; i += 1) assert.ok(m.names[i].x < m.names[i - 1].x, 'names run right to left');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('C47-B14: every bubble sits inside the band of its own tier, and that tier is the one its badge shows', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: RESULTS }, '', { mount });
  try {
    const { page } = ui;
    await toView(page, 'Value Map');
    const map = page.getByRole('region', { name: 'Value map' });
    await map.locator('[data-map-point]').first().waitFor({ timeout: 15000 });
    const radii = TIER_RADII; const pw = TIER_PW;
    const got = await map.evaluate((el, [rs]) => {
      const svg = el.querySelector('svg[aria-label="go/inspire score against yearly value"]');
      const nums = (d) => d.match(/-?\d+(?:\.\d+)?/g).map(Number);
      const c = [...svg.querySelectorAll('path[data-tier-curve]')].map((p) => nums(p.getAttribute('d')));
      const [sx, top] = c[0]; const [ex, ey] = c[0].slice(-2); const H = (ey - top) / rs[0]; const base = top + H; const W = (ex - sx) / rs[0]; const L = ex - W;
      return [...svg.querySelectorAll('[data-map-point]')].map((p) => ({ no: p.getAttribute('data-use-case-no'), a: (Number(p.getAttribute('cx')) - L) / W, b: (base - Number(p.getAttribute('cy'))) / H }));
    }, [radii]);
    assert.equal(got.length, 10);
    const drawn = Object.fromEntries(got.map((g) => [g.no, TIERS[3 - radii.filter((r) => ((1 - Math.min(1, g.a)) ** pw + (1 - Math.min(1, g.b)) ** pw) ** (1 / pw) >= r).length]]));
    const expect = Object.fromEntries(FACTS.map((f) => [f.id.replace(/^N(\d+)-U(\d+)$/, 'AI$1-UC$2'), tierOf(f, FACTS)]));
    assert.equal(new Set(Object.values(expect)).size, 4, 'fixture spans all four tiers');
    assert.deepEqual(drawn, expect, 'each bubble is in the band of its tier');
    await toView(page, 'Use cases');
    const badges = await page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').evaluateAll((els) => els.map((e) => [e.textContent, e.querySelector('[data-tier-badge]')?.getAttribute('data-tier-badge')]));
    FACTS.forEach((f, i) => assert.equal(badges.find(([t]) => new RegExp(`Case ${i + 1}(?!\\d)`).test(t))?.[1], tierOf(f, FACTS), `Case ${i + 1} badge`));
  } finally { await ui.close(); }
});

test('C178-B15: the value map paints the four tier labels after every bubble, each on a solid backing', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: RESULTS }, '', { mount });
  try {
    const { page } = ui;
    await toView(page, 'Value Map');
    const map = page.getByRole('region', { name: 'Value map' });
    await map.locator('[data-map-point]').first().waitFor({ timeout: 15000 });
    const m = await map.evaluate((el) => {
      const svg = el.querySelector('svg[aria-label="go/inspire score against yearly value"]');
      const all = [...svg.querySelectorAll('*')]; const at = (n) => all.indexOf(n);
      const labels = [...svg.querySelectorAll('g[data-tier-label]')];
      const lastBubble = Math.max(...[...svg.querySelectorAll('circle[data-map-bubble]')].map(at));
      return { n: labels.length, after: labels.every((g) => at(g) > lastBubble), backed: labels.every((g) => g.querySelector('rect[fill]')) };
    });
    assert.equal(m.n, 4);
    assert.ok(m.after, 'tier labels come after every bubble');
    assert.ok(m.backed, 'each tier label has a solid backing');
  } finally { await ui.close(); }
});
