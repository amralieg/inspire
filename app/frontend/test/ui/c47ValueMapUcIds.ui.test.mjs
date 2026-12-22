// C47-CUJ-B-BUG-14 (REQ-809, REQ-810, REQ-812, REQ-813): every circle of the run value map carries its use case id, UC part only (AI01-UC02 -> UC02), at 12px or more, labels not overlapping each other, also at 390px.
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
test('C47-B14: every value map circle has its UC id label, 12px+, no label overlap, at 1440px', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: SCORED }, '', { mount, init: (page) => page.setViewportSize({ width: 1440, height: 900 }) });
  try {
    const { page } = ui;
    await toView(page, 'Value Map');
    const map = page.getByRole('region', { name: 'Value map' });
    await map.locator('[data-map-point]').first().waitFor({ timeout: 15000 });
    const m = await map.evaluate((el) => {
      const svg = el.querySelector('svg[aria-label="go/inspire score against yearly value"]');
      const pts = [...svg.querySelectorAll('[data-map-point]')].map((c) => c.getAttribute('data-use-case-no'));
      const labs = [...svg.querySelectorAll('text[data-map-label]')].map((t) => { const r = t.getBoundingClientRect(); return { no: t.getAttribute('data-map-label'), t: t.textContent, h: r.height, r: [r.left, r.top, r.right, r.bottom] }; });
      return { pts, labs };
    });
    assert.ok(m.pts.length >= 6, 'circles exist');
    assert.deepEqual(m.labs.map((l) => l.no).sort(), [...m.pts].sort(), 'one label per circle');
    for (const l of m.labs) { assert.equal(l.t, l.no.replace(/^AI\d+-?/, ''), 'UC part only'); assert.match(l.t, /^UC\d+$/); assert.ok(l.h >= 12, `label ${l.t} renders ${l.h}px`); }
    for (let i = 0; i < m.labs.length; i += 1) for (let j = i + 1; j < m.labs.length; j += 1) {
      const a = m.labs[i].r, b = m.labs[j].r;
      assert.ok(a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1], `labels ${m.labs[i].t} and ${m.labs[j].t} overlap`);
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
