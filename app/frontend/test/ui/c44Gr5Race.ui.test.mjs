// c44 (GR-5 2 race): a run card's stats line shows its MVP count only once the portfolio read has answered; never a placeholder zero.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';

test.after(closeBrowser);

const ago = (ms) => new Date(Date.now() - ms).toISOString();
const session = { session_id: '91', business_name: 'Alpha Bakery', completed_percent: 100, processing_status: 'done', create_at: ago(60000), completed_on: ago(60000),
  business_runs: 1, business_rank: 1,
  usecase_overview: { total: 4, docs: 3, high: 1, meets: 2, below: 2, domains: 2, unread: {}, avg_inspire_score: 7.5, preview_use_cases: [], use_case_titles: [] } };
const state = {
  sessions: [session], portfolioRuns: [{ runs: '1', businesses: '1' }],
  portfolioUseCases: [{ sid: '91', is_total: '0', use_cases: '4', domains: '2', subdomains: '2', best_of_best: '0' }],
  portfolioMvps: [{ sid: '91', is_total: '0', mvps_started: '2', mvps_live: '2', mvps_building: '0', mvps_failed: '0', apps: '1', dashboards: '1', genie_spaces: '0', alerts: '0' }],
};
const DELAY_MS = 2000;
const mount = (app) => {
  app.use('/api/inspire/portfolio', (_req, _res, next) => setTimeout(next, DELAY_MS));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ runs: [], all: null, truncated: false, cap: 20 }));
};

test('GR-5 2 race: no "0 MVPs built" is shown before the portfolio answers; the real count follows', async () => {
  const ui = await openUi('choose', state, '', { mount });
  try {
    const stats = ui.page.locator('[data-run="91"] [data-run-stats]');
    await stats.waitFor({ timeout: 20000 });
    const seen = [];
    const t0 = Date.now();
    while (Date.now() - t0 < DELAY_MS + 3000) {
      const text = await stats.innerText();
      seen.push(text);
      if (/2 MVPs built/.test(text)) break;
      await ui.page.waitForTimeout(40);
    }
    assert.ok(seen.length > 1, 'the stats line was sampled while the portfolio was pending');
    assert.deepEqual(seen.filter((t) => /\b0 MVPs? built/.test(t)), [], 'never a fake 0 before the read answers');
    assert.match(seen.at(-1), /2 MVPs built/);
    assert.match(seen.at(-1), /4 use cases/);
  } finally { await ui.close(); }
});
