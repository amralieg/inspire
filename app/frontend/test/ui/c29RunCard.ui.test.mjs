// c29_runcard (REQ-575): each run card shows the average Inspire score and the value at stake on the inline end, its counts are chips that filter
// the run list, and a search box finds runs by name or use case title.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { inspireScoreFromUc } from '../../src/lib/useCaseFields.js';

test.after(closeBrowser);

const ago = (ms) => new Date(Date.now() - ms).toISOString();
const ucs = (scores, titles) => scores.map((s, i) => ({ Name: titles[i], inspire_score: s }));
const mean = (list) => list.reduce((sum, uc) => sum + inspireScoreFromUc(uc), 0) / list.length;
const RUNS = {
  81: { name: 'Alpha Bakery', ucs: ucs([8.0, 7.0, 6.5, 9.2], ['Forecast bread demand', 'Cut oven energy', 'Route deliveries', 'Spot waste early']) },
  82: { name: 'Beta Foods', ucs: ucs([5.1, 6.3, 4.4], ['Plan shift rosters', 'Price promotions', 'Predict stock-outs']) },
  83: { name: 'Gamma Retail', ucs: ucs([3.0, 4.0, 5.0], ['Score supplier risk', 'Match returns to causes', 'Reduce wasted packaging']) },
};
const sessions = Object.entries(RUNS).map(([sid, run], i) => ({
  session_id: sid, business_name: run.name, completed_percent: 100, processing_status: 'done', create_at: ago(60000 * (i + 1)), completed_on: ago(60000 * (i + 1)),
  business_runs: 1, business_rank: 1,
  usecase_overview: { total: run.ucs.length, high: 1, meets: 2, below: run.ucs.length - 2, domains: 2, unread: {}, avg_inspire_score: mean(run.ucs),
    preview_use_cases: run.ucs.slice(0, 2).map((uc) => ({ Name: uc.Name, name_with_technique: null })), use_case_titles: run.ucs.map((uc) => uc.Name) },
}));
const state = {
  sessions,
  portfolioRuns: [{ runs: '3', businesses: '3' }],
  portfolioUseCases: [
    { sid: null, is_total: '1', use_cases: '10', domains: '3', subdomains: '4', best_of_best: '0' },
    ...Object.entries(RUNS).map(([sid, run]) => ({ sid, is_total: '0', use_cases: String(run.ucs.length), domains: '2', subdomains: '2', best_of_best: '0' })),
  ],
  portfolioMvps: [
    { sid: null, is_total: '1', mvps_started: '3', mvps_live: '2', mvps_building: '1', mvps_failed: '0', apps: '1', dashboards: '1', genie_spaces: '1', alerts: '0' },
    { sid: '81', is_total: '0', mvps_started: '3', mvps_live: '2', mvps_building: '1', mvps_failed: '0', apps: '1', dashboards: '1', genie_spaces: '1', alerts: '0' },
  ],
};
const value = (amount) => ({ totals: [{ currency: 'USD', amount, calculated: 0, estimated: amount }], n: 3, n_calculated: 0, n_estimated: 1, n_measured: 0, n_none: 0, n_shared: 0 });
const TOTALS = { runs: [{ session_id: '81', run_value: value(3.1e6) }, { session_id: '82', run_value: value(1.2e6) }, { session_id: '83', run_value: value(0.4e6) }],
  all: value(4.7e6), truncated: false, cap: 20 };
const mount = (app) => app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));
const CHIPS = ['use_cases', 'quality_bar', 'high_priority', 'domains', 'mvps_built', 'mvps_building', 'mvps_failed'];
const rows = (page) => page.locator('[data-run]').evaluateAll((els) => els.map((el) => el.getAttribute('data-run')));

async function open() {
  const ui = await openUi('choose', state, '', { mount });
  await ui.page.locator('[data-run="83"] [data-metric="value"]').waitFor({ timeout: 20000 });
  return ui;
}

test('REQ-575 a: each run card holds its average Inspire score and its value at stake in one right-hand column', async () => {
  const ui = await open();
  try {
    for (const sid of Object.keys(RUNS)) {
      const aside = ui.page.locator(`[data-run="${sid}"] [data-run-aside]`);
      await aside.waitFor({ timeout: 10000 });
      assert.equal((await aside.locator('[data-metric="score"]').innerText()).includes(mean(RUNS[sid].ucs).toFixed(1)), true, `run ${sid} average score ${mean(RUNS[sid].ucs).toFixed(1)}`);
      assert.equal(await aside.locator('[data-metric="value"]').count(), 1, `run ${sid} value box sits in the same column`);
      // REQ-576: the one disclaimer moved to the top of the page; the card keeps its own provisional status word.
      assert.match(await aside.innerText(), /provisional estimate/, `run ${sid} keeps the provisional status, named Provisional estimate (REQ-497)`);
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-575 b: seven chips show the counts; MVPs built filters the list, is pressed, and Clear filter restores it', async () => {
  const ui = await open();
  try {
    const { page } = ui;
    const chips = await page.locator('[data-run="81"] [data-run-chip]').evaluateAll((els) => els.map((el) => [el.getAttribute('data-run-chip'), el.textContent.replace(/\s+/g, ' ').trim()]));
    assert.deepEqual(chips.map(([key]) => key), CHIPS);
    assert.match(chips[0][1], /^4 use cases/);
    assert.match(chips[4][1], /^2 MVPs built/);
    assert.match(chips[5][1], /^1 building/);
    assert.deepEqual(await rows(page), ['81', '82', '83']);
    const built = page.locator('[data-run="81"] [data-run-chip="mvps_built"]');
    assert.equal(await built.getAttribute('aria-pressed'), 'false');
    await built.click();
    assert.deepEqual(await rows(page), ['81']);
    assert.equal(await page.locator('[data-run="81"] [data-run-chip="mvps_built"]').getAttribute('aria-pressed'), 'true');
    await page.getByRole('button', { name: 'Clear filter' }).click();
    assert.deepEqual(await rows(page), ['81', '82', '83']);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-575 c: search finds a run by a use case title that is not in its preview, names it, and says so when nothing matches', async () => {
  const ui = await open();
  try {
    const { page } = ui;
    const box = page.getByRole('searchbox', { name: 'Search runs and use cases' });
    await box.fill('wasted packaging');
    assert.deepEqual(await rows(page), ['83']);
    assert.match(await page.locator('[data-run="83"] [data-run-match]').innerText(), /Reduce wasted packaging/);
    await box.fill('no such thing anywhere');
    assert.deepEqual(await rows(page), []);
    await page.locator('[data-runs-empty]').waitFor();
    await page.getByRole('button', { name: 'Clear search' }).click();
    assert.deepEqual(await rows(page), ['81', '82', '83']);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-575 d: the score column sits on the inline end, right in left-to-right and left in right-to-left', async () => {
  const ui = await open();
  try {
    const { page } = ui;
    const side = () => page.evaluate(() => {
      const card = document.querySelector('[data-run="81"]').getBoundingClientRect();
      const aside = document.querySelector('[data-run="81"] [data-run-aside]').getBoundingClientRect();
      return (aside.left + aside.right) / 2 - (card.left + card.right) / 2;
    });
    assert.ok(await side() > 0, 'left to right: the column is right of the card centre');
    await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
    assert.ok(await side() < 0, 'right to left: the column is left of the card centre');
  } finally { await ui.close(); }
});

// REQ-593 M4, B3 (Amr 29 Nov): a run still going opens Monitor, a finished one opens Review; the run card score box reads Avg Inspire Score.
test('REQ-593 M4: clicking a running run opens Monitor, a done run opens Review', async () => {
  const live = { ...sessions[0], session_id: '90', business_name: 'Delta Live', processing_status: 'processing', completed_percent: 40, completed_on: null, last_updated: ago(1000), run_id: '555' };
  const ui = await openUi('choose', { ...state, sessions: [live, ...sessions] }, '', { mount });
  try {
    const { page } = ui;
    await page.locator('[data-run="90"]').waitFor({ timeout: 20000 });
    await page.locator('[data-run="90"] button').first().click();
    // RC6-DIS-03: the card hands Monitor the run it knows, so More offers Stop whatever the URL.
    await page.waitForFunction(() => /^#\/monitor/.test(window.location.hash), null, { timeout: 10000 });
    assert.equal(await page.evaluate(() => window.location.hash), '#/monitor/90/555');
    await page.goBack();
    await page.locator('[data-run="81"] button').first().click();
    await page.waitForFunction(() => /^#\/review/.test(window.location.hash), null, { timeout: 10000 });
  } finally { await ui.close(); }
});

// RC6-DIS-13 (T-DIS-14): a failed card opens the failure explanation (Monitor), never an empty Review.
test('RC6-DIS-13: clicking a failed run opens Monitor with its run', async () => {
  const failed = { ...sessions[0], session_id: '92', business_name: 'Zeta Failed', processing_status: 'failed', completed_percent: 40, completed_on: ago(1000), last_updated: ago(1000), run_id: '556' };
  const ui = await openUi('choose', { ...state, sessions: [failed, ...sessions] }, '', { mount });
  try {
    const { page } = ui;
    await page.locator('[data-run="92"]').waitFor({ timeout: 20000 });
    await page.locator('[data-run="92"] button').first().click();
    await page.waitForFunction(() => /^#\/monitor/.test(window.location.hash), null, { timeout: 10000 });
    assert.equal(await page.evaluate(() => window.location.hash), '#/monitor/92/556');
  } finally { await ui.close(); }
});

test('REQ-593 B3: the run card score box is the blue Average score box', async () => {
  const ui = await open();
  try {
    const box = ui.page.locator('[data-run="81"] [data-metric="score"]');
    assert.equal(await box.getAttribute('data-stat'), 'Average score');
    assert.ok((await box.innerText()).includes(mean(RUNS[81].ucs).toFixed(1)));
  } finally { await ui.close(); }
});

// RC5-587-01: a running run's card counts the use cases from the same steps Monitor and Review read, not from the finished-run table (run 1 only).
test('RC5-587-01: a running run card shows the live use case and domain count Monitor shows', async () => {
  const live = { ...sessions[0], session_id: '91', business_name: 'Epsilon Live', processing_status: 'processing', completed_percent: 40, completed_on: null, last_updated: ago(1000),
    usecase_overview: { total: 26, high: 1, meets: 19, below: 7, domains: 1, unread: {}, preview_use_cases: [], use_case_titles: [] } };
  const stepUcs = Array.from({ length: 269 }, (_, i) => ({ id: i + 1, name: `Live use case number ${i + 1}`, ...(i < 10 ? { business_domain: 'Sales' } : {}) }));
  const steps = [{ step_id: 1, stage_name: 'Generate', step_name: 'Use Cases', status: 'ended_success', last_updated: ago(2000), result_json: { event_at: ago(2000), use_cases: stepUcs } }];
  const ui = await openUi('choose', { ...state, sessions: [live, ...sessions] }, '', { mount: (app) => { mount(app); app.get('/api/inspire/steps', (_req, res) => res.json({ steps })); } });
  try {
    const chip = (key) => ui.page.locator(`[data-run="91"] [data-run-chip="${key}"]`);
    await chip('use_cases').waitFor({ timeout: 20000 });
    await ui.page.waitForFunction(() => /^269 use cases so far/.test(document.querySelector('[data-run="91"] [data-run-chip="use_cases"]')?.textContent.trim() || ''), null, { timeout: 10000 });
    assert.match((await chip('domains').innerText()).replace(/\s+/g, ' ').trim(), /^2 domains/);
  } finally { await ui.close(); }
});

// RC5-G-01: the page shell (title, start button) shows at once while the runs list loads.
test('RC5-G-01: the Start shell shows while the runs list is still loading', async () => {
  const ui = await openUi('choose', state, '', { mount: (app) => { mount(app); app.get('/api/inspire/sessions', async (req, res, next) => { await new Promise((r) => setTimeout(r, 4000)); next(); }); } });
  try {
    await ui.page.locator('[data-runs-loading]').waitFor({ timeout: 3000 });
    await ui.page.locator('[data-runs-loading] [role="status"]').waitFor({ timeout: 500 });
    // REQ-803 (dcb06d8b5, newer than c19 gui3 618d31bee): the skeleton carries the one Start button, so it shows while loading; once the runs load there is still exactly one.
    assert.equal(await ui.page.locator('[data-start-new]').count(), 1, 'the loading skeleton carries the one Start button');
    await ui.page.locator('[data-runs-loading]').waitFor({ state: 'detached', timeout: 15000 });
    await ui.page.locator('[data-start-new]').first().waitFor({ timeout: 15000 });
    assert.equal(await ui.page.locator('[data-start-new]').count(), 1, 'one Start button after the runs load');
    assert.equal(await ui.page.getByRole('heading', { name: 'Welcome back' }).count(), 1, 'the page title is there while loading');
  } finally { await ui.close(); }
});

// GR-2 / GR-5 (REQ-630, REQ-631, REQ-633): three aligned metric boxes on every run row, an overall band, a Recent | Value sort, run status and run stats.
import { moneyText } from '../../src/lib/valueWizard.js';
import { consultantSaved } from '../../src/lib/consultantSaved.js';

const gr = (id, name, scores, { status = 'done', pct = 100, ageMin = 10 } = {}) => {
  const list = ucs(scores, scores.map((_, i) => `${name} case ${i + 1}`));
  const fin = pct >= 100;
  return { id, list, session: {
    session_id: id, business_name: name, completed_percent: pct, processing_status: status, create_at: ago(60000 * ageMin), last_updated: ago(60000 * ageMin), completed_on: fin ? ago(60000 * ageMin) : null,
    business_runs: 1, business_rank: 1,
    usecase_overview: { total: list.length, high: 1, meets: 2, below: 0, domains: 2, docs: list.length - 1, unread: {}, avg_inspire_score: mean(list), preview_use_cases: [], use_case_titles: list.map((u) => u.Name) } } };
};
const grState = (runs, amounts) => ({
  sessions: runs.map((r) => r.session), portfolioRuns: [{ runs: String(runs.length), businesses: String(runs.length) }],
  portfolioUseCases: runs.map((r) => ({ sid: r.id, is_total: '0', use_cases: String(r.list.length), domains: '2', subdomains: '2', best_of_best: '0' })),
  portfolioMvps: runs.map((r) => ({ sid: r.id, is_total: '0', mvps_started: '2', mvps_live: '2', mvps_building: '0', mvps_failed: '0', apps: '1', dashboards: '1', genie_spaces: '0', alerts: '0' })),
  amounts });
const grMount = (amounts, allAmount) => (app) => app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({
  runs: Object.entries(amounts).map(([sid, amount]) => ({ session_id: sid, run_value: value(amount) })), all: value(allAmount ?? Object.values(amounts).reduce((a, b) => a + b, 0)), truncated: false, cap: 20 }));
const grOpen = async (runs, amounts, allAmount) => {
  const ui = await openUi('choose', grState(runs, amounts), '', { mount: grMount(amounts, allAmount) });
  await ui.page.locator(`[data-run="${runs[0].id}"] [data-metric]`).first().waitFor({ timeout: 20000 });
  return ui;
};
const metrics = (page, sid) => page.locator(`[data-run="${sid}"] [data-metric]`).evaluateAll((els) => els.map((el) => [el.getAttribute('data-metric'), Math.round(el.getBoundingClientRect().left * 10) / 10]));
const A = gr('91', 'Alpha Bakery', [8.0, 7.0, 6.5, 9.2], { ageMin: 30 });
const B = gr('92', 'Beta Foods', [5.1, 6.3, 4.4], { ageMin: 10 });
const C = gr('93', 'Gamma Retail', [3.0, 4.0, 5.0], { ageMin: 20 });
const THREE = [A, B, C];
const AMOUNTS = { 91: 48e6, 93: 21e6 };

test('GR-2 1: every run row has exactly three metric boxes (score, value, saved) on shared columns', async () => {
  const ui = await grOpen(THREE, AMOUNTS);
  try {
    const first = await metrics(ui.page, '91');
    assert.deepEqual(first.map(([m]) => m), ['score', 'value', 'saved']);
    for (const sid of ['92', '93']) {
      const got = await metrics(ui.page, sid);
      assert.deepEqual(got.map(([m]) => m), ['score', 'value', 'saved'], `run ${sid} boxes`);
      got.forEach(([, x], i) => assert.ok(Math.abs(x - first[i][1]) <= 1, `run ${sid} box ${i} left ${x} vs ${first[i][1]}`));
    }
  } finally { await ui.close(); }
});

test('GR-2 2: the overall band shows score, value, saved from all runs', async () => {
  const ui = await grOpen(THREE, AMOUNTS);
  try {
    const band = ui.page.locator('[data-overall]');
    assert.deepEqual(await band.locator('[data-metric]').evaluateAll((els) => els.map((el) => el.getAttribute('data-metric'))), ['score', 'value', 'saved']);
    const all = [...A.list, ...B.list, ...C.list];
    assert.match(await band.locator('[data-metric="score"]').innerText(), new RegExp(mean(all).toFixed(1).replace('.', '\\.')));
    assert.ok((await band.locator('[data-metric="value"]').innerText()).includes(moneyText('USD', 69e6)), 'overall value 69M');
    const saved = consultantSaved({ use_cases: all.length, mvps: 6, docs: [A, B, C].reduce((a, r) => a + r.list.length - 1, 0) }).amount; // REQ-AUD-12: documents count (fixture docs = list.length - 1 per run)
    assert.ok((await band.locator('[data-metric="saved"]').innerText()).includes(moneyText('USD', saved)), `overall saved ${saved}`);
  } finally { await ui.close(); }
});

test('RC11K5-K03b-04: the overall value is the server all-runs total (overlap counted once), never the sum of every run, and never raw digits before a suffix', async () => {
  const ui = await grOpen(THREE, AMOUNTS, 52e6);
  try {
    const text = await ui.page.locator('[data-overall] [data-metric="value"]').innerText();
    assert.ok(text.includes(moneyText('USD', 52e6)), `overall value 52M, got ${text}`);
    assert.ok(!text.includes(moneyText('USD', 69e6)), 'not the 69M client sum');
  } finally { await ui.close(); }
});

test('GR-2 3: Value sort orders 48M, 21M, none; Recent orders by date; the choice survives a reload', async () => {
  const ui = await grOpen(THREE, AMOUNTS);
  try {
    const { page } = ui;
    const sort = page.locator('[data-run-sort]');
    assert.deepEqual(await rows(page), ['92', '93', '91'], 'Recent default');
    await sort.getByRole('button', { name: 'Value', exact: true }).click();
    assert.deepEqual(await rows(page), ['91', '93', '92']);
    await page.reload();
    await page.locator('[data-run="91"] [data-metric]').first().waitFor({ timeout: 20000 });
    assert.deepEqual(await rows(page), ['91', '93', '92'], 'reload keeps Value');
    await sort.getByRole('button', { name: 'Recent', exact: true }).click();
    assert.deepEqual(await rows(page), ['92', '93', '91']);
  } finally { await ui.close(); }
});

test('GR-2 4: a run with no value shows a dash and "not calculated yet" in its value box', async () => {
  const ui = await grOpen(THREE, AMOUNTS);
  try {
    const box = ui.page.locator('[data-run="92"] [data-metric="value"]');
    const text = await box.innerText();
    assert.match(text, /(^|\n)-(\n|$)/); // plain dash (plainPunctuation, 48f9cdbba)
    assert.match(text, /not calculated yet/);
  } finally { await ui.close(); }
});

const MIX = [A, gr('94', 'Delta Running', [9.9, 9.8], { status: 'running', pct: 40, ageMin: 2 }), gr('95', 'Echo Deferred', [9.7], { status: 'deferred', pct: 0, ageMin: 3 }), gr('96', 'Foxtrot Cancelled', [9.6], { status: 'cancelled', pct: 20, ageMin: 4 })];
const MIX_AMOUNTS = { 91: 48e6, 94: 100e6, 95: 100e6, 96: 100e6 };

test('GR-5 1: running, deferred, cancelled and done rows each carry a status chip and the same three box columns', async () => {
  const ui = await grOpen(MIX, MIX_AMOUNTS);
  try {
    const first = await metrics(ui.page, '91');
    const want = { 91: 'finished', 94: 'running', 95: 'deferred', 96: 'cancelled' };
    for (const [sid, status] of Object.entries(want)) {
      assert.equal(await ui.page.locator(`[data-run="${sid}"] [data-run-status]`).getAttribute('data-run-status'), status, `run ${sid} status`);
      const got = await metrics(ui.page, sid);
      assert.deepEqual(got.map(([m]) => m), ['score', 'value', 'saved'], `run ${sid} boxes`);
      got.forEach(([, x], i) => assert.ok(Math.abs(x - first[i][1]) <= 1, `run ${sid} box ${i} aligned`));
    }
    assert.match(await ui.page.locator('[data-run="95"] [data-metric="value"]').innerText(), /deferred/);
  } finally { await ui.close(); }
});

test('GR-5 2: each row has a stats line with its use cases, MVPs and documents counts', async () => {
  const ui = await grOpen(MIX, MIX_AMOUNTS);
  try {
    const text = await ui.page.locator('[data-run="91"] [data-run-stats]').innerText();
    assert.match(text, /4 use cases/);
    assert.match(text, /2 MVPs built/);
    assert.match(text, /3 documents/, 'REQ-633: the documents count of the run sits beside use cases and MVPs');
  } finally { await ui.close(); }
});

test('GR-5 3: the overall band counts only finished runs', async () => {
  const ui = await grOpen(MIX, MIX_AMOUNTS, 48e6);
  try {
    const band = ui.page.locator('[data-overall]');
    assert.ok((await band.locator('[data-metric="value"]').innerText()).includes(moneyText('USD', 48e6)), 'value only from the finished run');
    assert.match(await band.locator('[data-metric="score"]').innerText(), new RegExp(mean(A.list).toFixed(1).replace('.', '\\.')));
    assert.match(await band.innerText(), /across 4 use cases in 1 run/);
  } finally { await ui.close(); }
});
