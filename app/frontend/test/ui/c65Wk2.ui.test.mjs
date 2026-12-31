// REQ-C65-006 (wk2): live-screen proofs for rows an earlier batch left WALK-NEEDED.
// REQ-595 (Amr: "do not say build 2 MVP while both failed"): a run whose two builds both failed says 0 MVPs built and 2 failed, never 2 MVPs.
// REQ-627 (Amr: an Inspire icon for the whole App): the header mark is the go/inspire mark, it loads, is square and big enough at both screens,
// and the tab icon is the same file.
// REQ-630 (Amr: three aligned boxes on each run line): score, value and saved boxes line up in columns across rows at 1440x900 and 1280x800.
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const ago = (ms) => new Date(Date.now() - ms).toISOString();
const run = (sid, name, i) => ({
  session_id: sid, business_name: name, completed_percent: 100, processing_status: 'done', create_at: ago(60000 * (i + 1)), completed_on: ago(60000 * (i + 1)),
  business_runs: 1, business_rank: 1,
  usecase_overview: { total: 3, high: 1, meets: 2, below: 1, domains: 2, unread: {}, avg_inspire_score: 6.5,
    preview_use_cases: [{ Name: 'Forecast demand', name_with_technique: null }], use_case_titles: ['Forecast demand', 'Cut energy', 'Route trucks'] },
});
const state = {
  sessions: [run('91', 'Both Failed Bakery', 0), run('92', 'Plain Foods', 1), run('93', 'Third Retail', 2)],
  portfolioRuns: [{ runs: '3', businesses: '3' }],
  portfolioUseCases: [{ sid: null, is_total: '1', use_cases: '9', domains: '3', subdomains: '4', best_of_best: '0' },
    ...['91', '92', '93'].map((sid) => ({ sid, is_total: '0', use_cases: '3', domains: '2', subdomains: '2', best_of_best: '0' }))],
  portfolioMvps: [
    { sid: null, is_total: '1', mvps_started: '2', mvps_live: '0', mvps_building: '0', mvps_failed: '2', apps: '0', dashboards: '0', genie_spaces: '0', alerts: '0' },
    { sid: '91', is_total: '0', mvps_started: '2', mvps_live: '0', mvps_building: '0', mvps_failed: '2', apps: '0', dashboards: '0', genie_spaces: '0', alerts: '0' },
  ],
};
const value = (amount) => ({ totals: [{ currency: 'USD', amount, calculated: 0, estimated: amount }], n: 3, n_calculated: 0, n_estimated: 1, n_measured: 0, n_none: 0, n_shared: 0 });
const TOTALS = { runs: ['91', '92', '93'].map((session_id, i) => ({ session_id, run_value: value(3e6 - i * 1e6) })), all: value(6e6), truncated: false, cap: 20 };
const mount = (app) => app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));
const SCREENS = [{ width: 1440, height: 900 }, { width: 1280, height: 800 }];

async function open() {
  const ui = await openUi('choose', state, '', { mount });
  await ui.page.locator('[data-run="93"] [data-metric="value"]').waitFor({ timeout: 20000 });
  return ui;
}

test('REQ-595: a run whose two builds both failed reads 0 MVPs built and 2 failed, never "2 MVPs"', async () => {
  const ui = await open();
  try {
    const card = ui.page.locator('[data-run="91"]');
    const stats = (await card.locator('[data-run-stats]').innerText()).replace(/\s+/g, ' ');
    assert.match(stats, /0 MVPs built/, stats);
    assert.doesNotMatch(stats, /\b2 MVPs?\b/, stats);
    assert.match((await card.locator('[data-run-chip="mvps_failed"]').innerText()).replace(/\s+/g, ' '), /^2 failed/);
    assert.match((await card.locator('[data-run-chip="mvps_built"]').innerText()).replace(/\s+/g, ' '), /^0 MVPs built/);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-627: the header mark is the go/inspire icon file, loaded, square and at least 20px at 1440x900 and 1280x800, and the tab icon is that file', async () => {
  const ui = await openUi('app', { ...REVIEW_STATE, knownRuns: ['42'] }, '&review=42', { mount: (app) => { app.get('/api/defaults', (_q, r) => r.json({ envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' })); app.get('/api/showcase', (_q, r) => r.json({})); } });
  try {
    const { page } = ui;
    const html = fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    const icon = /<link rel="icon"[^>]*href="([^"]+)"/.exec(html)?.[1];
    assert.equal(icon, '/favicon.svg', 'index.html names the tab icon');
    const body = await (await page.request.get(new URL(icon, page.url()).href)).text();
    assert.match(body, /<svg[^>]+viewBox/);
    for (const size of SCREENS) {
      await page.setViewportSize(size);
      const logo = page.locator('img[alt="go/inspire"]').first();
      await logo.waitFor({ timeout: 15000 });
      assert.match(await logo.getAttribute('src'), /^\/favicon\.svg#bare/);
      const m = await logo.evaluate((el) => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height, left: r.left, top: r.top, ok: el.complete && el.naturalWidth > 0 }; });
      assert.ok(m.ok, 'the mark loads');
      assert.ok(m.w >= 20 && Math.abs(m.w - m.h) < 1, `square, >= 20px: ${m.w}x${m.h} at ${size.width}`);
      assert.ok(m.left >= 0 && m.top >= 0 && m.left + m.w <= size.width && m.top + m.h <= size.height, 'inside the screen');
    }
  } finally { await ui.close(); }
});

test('REQ-630: each run line has the score, value and saved boxes, in the same columns on every row, never overlapping, at 1440x900 and 1280x800', async () => {
  const ui = await open();
  try {
    const { page } = ui;
    for (const size of SCREENS) {
      await page.setViewportSize(size);
      await page.locator('[data-run="93"] [data-metric="saved"]').waitFor({ timeout: 15000 });
      const grid = await page.evaluate(() => ['91', '92', '93'].map((sid) => {
        const row = document.querySelector(`[data-run="${sid}"]`);
        return ['score', 'value', 'saved'].map((k) => { const r = row.querySelector(`[data-metric="${k}"]`).getBoundingClientRect(); return { k, left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height) }; });
      }));
      for (let c = 0; c < 3; c += 1) {
        const col = grid.map((r) => r[c]);
        assert.ok(col.every((b) => Math.abs(b.left - col[0].left) <= 1 && Math.abs(b.w - col[0].w) <= 1), `${col[0].k} column aligned at ${size.width}: ${JSON.stringify(col)}`);
        assert.ok(col[0].w >= 60 && col[0].h >= 30, `${col[0].k} box has a size: ${col[0].w}x${col[0].h}`);
      }
      for (const r of grid) assert.ok(r[0].right <= r[1].left + 1 && r[1].right <= r[2].left + 1, `boxes do not overlap at ${size.width}: ${JSON.stringify(r)}`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, 'no sideways scroll');
    }
  } finally { await ui.close(); }
});
