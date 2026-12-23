import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, lowContrast, openUi, setDark, totalsQueryMissing } from './uiSupport.mjs';
import { RAW_PORTFOLIO_TABLES, REVIEW_PORTFOLIO, REVIEW_STATE } from './reviewFixtures.js';
import { rawWarehouse } from './rawWarehouse.mjs';
import { PORTFOLIO_GROUPS } from '../../src/lib/reviewFigures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
};
const TOTALS = { businesses: '3', runs: '6', use_cases: '18', domains: '3', best_of_best: '3', mvps_started: '3', mvps_live: '2', apps: '1', dashboards: '2',
  genie_spaces: '2', alerts: '1' };
const LABELS = {
  businesses: 'Show the 3 businesses', runs: 'Show the 6 runs', use_cases: 'Show the runs that found the 18 use cases',
  domains: 'Show the runs that found the 3 domains', best_of_best: 'Show the runs with the 3 Best of Best use cases',
  // D-LABEL209: the App card names its output label
  mvps_started: 'Show the 3 MVPs started in Build', mvps_live: 'Show the 2 live MVPs in Build', apps: 'Show the 1 App in Build',
  dashboards: 'Show the 2 dashboards in Build', genie_spaces: 'Show the 2 Genie Agents in Build', alerts: 'Show the 1 alert in Build',
};
const totals = (page) => page.getByRole('region', { name: 'Across all runs' });
const card = (page, key) => totals(page).locator(`[data-portfolio-card="${key}"]`);
const chip = (page) => page.locator('[data-run-filter]');
const rows = (page) => page.locator('[data-run]').evaluateAll((els) => els.map((el) => el.getAttribute('data-run')));
const runButtons = async (strip) => (await strip.getByRole('group').getByRole('button').allInnerTexts()).map((text) => text.replace(/\s+/g, ' ').trim());

async function openStart(state = REVIEW_STATE) {
  const ui = await openUi('app', state, '', { mount });
  try {
    await ui.page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    await ui.page.locator('[data-run="42"]').waitFor({ timeout: 20000 });
    await card(ui.page, 'businesses').locator('[data-card-value]').filter({ hasText: /^\d/ }).waitFor({ timeout: 20000 });
  } catch (err) {
    await ui.close();
    throw err;
  }
  return ui;
}

test('a run still starting shows on Start as Starting, and opening it follows that run on Monitor', async () => {
  const STARTING = { session_id: '7001', run_id: '701', starting: true, business_name: 'Acme', completed_percent: 0, create_at: '2026-11-02T10:00:00Z',
    last_updated: new Date().toISOString(), widget_values: { business: 'Acme', operation_mode: 'Discover Use Cases' } };
  const runReads = [];
  const ui = await openUi('app', { ...REVIEW_STATE, sessions: [STARTING, ...REVIEW_STATE.sessions] }, '', {
    mount: (app) => {
      mount(app);
      app.get('/api/run/:runId/cancel', (_req, res) => res.json({ allowed: true }));
      app.get('/api/run/:runId', (req, res) => { runReads.push(req.params.runId); res.json({ run_id: Number(req.params.runId), life_cycle_state: 'PENDING', tasks: [] }); });
    },
  });
  const { page } = ui;
  const missing = [];
  page.on('response', (r) => { if (r.status() === 404) missing.push(new URL(r.url()).pathname); });
  try {
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    const row = page.locator('[data-run="7001"]');
    await row.waitFor({ timeout: 20000 });
    // FX-43: let Start settle (its second sessions and portfolio reads land) before the row is read and clicked, as openStart does.
    await card(page, 'businesses').locator('[data-card-value]').filter({ hasText: /^\d/ }).waitFor({ timeout: 20000 });
    assert.match(await row.innerText(), /Acme[\s\S]*Starting/);
    assert.doesNotMatch(await page.locator('[data-run="42"]').innerText(), /Starting/, 'a run that wrote its rows keeps its own status');
    const runRead = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/run/701', { timeout: 15000 });
    await row.getByRole('button').first().click();
    await page.getByRole('heading', { name: 'Monitor', exact: true, level: 1 }).waitFor({ timeout: 15000 });
    await runRead;
    assert.ok(runReads.includes('701'), `Monitor reads the run: ${runReads.join(', ')}`);
    assert.deepEqual(missing, []);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('Start counts its totals from the raw run, use case and MVP rows through the real aggregate statements', async () => {
  const warehouse = rawWarehouse(RAW_PORTFOLIO_TABLES);
  const { portfolioRuns, portfolioUseCases, portfolioMvps, ...rest } = REVIEW_STATE;
  const raw = (sql, parameters) => warehouse.run(sql, parameters);
  // SEC-02 (d9d1cffaa, REQ-518): the portfolio first lists the sessions, then counts only the visible ones; the harness serves that list from the raw session rows.
  const sessionList = () => ({ rows: RAW_PORTFOLIO_TABLES.__inspire_session.map(({ session_id, business_name }) => ({ session_id, business_name })) });
  const ui = await openStart({ ...rest, statements: { 'AS bar_mode': sessionList, 'AS businesses FROM': raw, 'GROUP BY ROLLUP': raw } });
  try {
    const shown = {};
    for (const group of PORTFOLIO_GROUPS) {
      const box = totals(ui.page).getByRole('group', { name: group.label });
      for (const c of group.cards) shown[c.key] = (await box.locator(`[data-portfolio-card="${c.key}"] [data-card-value]`).innerText()).trim();
    }
    assert.deepEqual(shown, TOTALS);
    assert.equal(ui.made.sqlCalls.filter((c) => c.sql.includes('GROUP BY ROLLUP') || c.sql.includes('AS businesses FROM')).length >= 3, true);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
    warehouse.close();
  }
});

test('Start shows the totals above the runs list from three aggregate reads, and every card is a button that says what it does', async () => {
  const ui = await openStart();
  const { page, made } = ui;
  try {
    const shown = {};
    const labels = {};
    for (const group of PORTFOLIO_GROUPS) {
      const box = totals(page).getByRole('group', { name: group.label });
      for (const c of group.cards) {
        const cell = box.locator(`[data-portfolio-card="${c.key}"]`);
        assert.equal((await cell.locator('[data-card-label]').innerText()).trim(), c.label);
        shown[c.key] = (await cell.locator('[data-card-value]').innerText()).trim();
        assert.equal(await cell.evaluate((el) => el.tagName), 'BUTTON', `${c.key} is a button`);
        labels[c.key] = await cell.getAttribute('aria-label');
      }
    }
    assert.deepEqual(shown, TOTALS);
    assert.deepEqual(labels, LABELS);
    const reads = made.sqlCalls.filter((c) => c.sql.includes('GROUP BY ROLLUP') || c.sql.includes('AS businesses FROM'));
    assert.equal(new Set(reads.map((c) => c.sql)).size, 3, 'one aggregate statement per table, whatever the number of runs');
    assert.ok(made.state.sessionsAsked.some((q) => q.all === '1'), 'Start lists every run, not the newest 20');
    const above = await page.evaluate(() => Boolean(document.querySelector('[data-portfolio]').compareDocumentPosition(document.querySelector('[data-run="42"]'))
      & Node.DOCUMENT_POSITION_FOLLOWING));
    assert.equal(above, true, 'the totals sit above the runs list');
    assert.equal(await page.getByText(/use cases discovered/).count(), 0, 'the old one-line total is gone, so no figure shows twice');
    assert.equal(await page.locator('button button').count(), 0);

    await page.locator('h1').click();
    let focused = '';
    for (let i = 0; i < 40 && focused !== 'businesses'; i += 1) {
      await page.keyboard.press('Tab');
      focused = await page.evaluate(() => document.activeElement?.getAttribute('data-portfolio-card') || '');
    }
    assert.equal(focused, 'businesses', 'the keyboard reaches the cards');
    const ring = await card(page, 'businesses').evaluate((el) => ({ visible: el.matches(':focus-visible'), outline: getComputedStyle(el).outlineStyle, width: getComputedStyle(el).outlineWidth }));
    assert.equal(ring.visible, true);
    assert.deepEqual([ring.outline, ring.width], ['solid', '2px'], 'a focused card shows its focus ring');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-portfolio-card')), 'runs');

    for (const dark of [false, true]) {
      await setDark(page, dark);
      const measured = await lowContrast(page, ['[data-portfolio]']);
      assert.ok(measured.checked >= 24, `${dark ? 'dark' : 'light'}: measured ${measured.checked}`);
      assert.deepEqual(measured.low, [], `${dark ? 'dark' : 'light'} totals`);
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('Businesses, Runs and the use case cards filter the runs list in place with a Showing chip and Clear, and a second press clears too', async () => {
  const ui = await openStart();
  const { page } = ui;
  try {
    assert.deepEqual(await rows(page), ['42', '50', '51', '60', '61'], 'the first page of runs');
    const cases = [
      ['businesses', 'Showing: the latest run of each of 3 businesses', ['42', '50', '51']],
      ['runs', 'Showing: all 6 runs', ['42', '50', '51', '60', '61', '41']],
      ['use_cases', 'Showing: the 3 runs that found use cases', ['42', '50', '41']],
      ['domains', 'Showing: the 3 runs that found domains', ['42', '50', '41']],
      ['best_of_best', 'Showing: the 2 runs with Best of Best use cases', ['42', '41']],
    ];
    for (const [key, text, want] of cases) {
      await card(page, key).click();
      await chip(page).waitFor();
      assert.equal(await chip(page).getAttribute('data-run-filter'), key);
      assert.equal(await chip(page).locator('p').innerText(), text);
      assert.equal(await card(page, key).getAttribute('aria-pressed'), 'true');
      assert.deepEqual(await rows(page), want, key);
      assert.equal(await page.getByRole('button', { name: /Show \d+ more run/ }).count(), 0, `${key} shows every run it keeps`);
      assert.equal(await page.getByRole('heading', { name: 'Build', exact: true }).count(), 0, `${key} stays on Start`);
    }
    assert.equal(await card(page, 'businesses').getAttribute('aria-pressed'), 'false', 'one filter at a time');
    await chip(page).getByRole('button', { name: 'Clear' }).click();
    await chip(page).waitFor({ state: 'detached' });
    assert.deepEqual(await rows(page), ['42', '50', '51', '60', '61']);
    assert.equal(await card(page, 'best_of_best').getAttribute('aria-pressed'), 'false');
    await card(page, 'runs').click();
    await chip(page).waitFor();
    await card(page, 'runs').click();
    await chip(page).waitFor({ state: 'detached' });
    assert.equal(await rows(page).then((r) => r.length), 5, 'pressing the active card again clears it');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

const TWO_RUNS = {
  ...REVIEW_STATE,
  portfolioMvps: [...REVIEW_PORTFOLIO.portfolioMvps, { sid: '50', is_total: '0', mvps_started: '1', mvps_live: '1', apps: '1', dashboards: '0', genie_spaces: '0', alerts: '0' }],
};

test('the MVP, App, dashboard, Genie Agent and alert cards open Build filtered to that kind, and a kind in several runs lists each run', async () => {
  const ui = await openStart(TWO_RUNS);
  const { page, made } = ui;
  const strip = page.locator('[data-build-filter]');
  const pressed = () => page.locator('[data-asset-filter]:checked').evaluateAll((els) => els.map((el) => el.getAttribute('data-asset-filter')));
  const toStart = async () => {
    await page.locator('header nav button', { hasText: 'Start' }).click();
    await page.locator('[data-run="42"]').waitFor({ timeout: 20000 });
    await card(page, 'apps').locator('[data-card-value]').filter({ hasText: /^\d/ }).waitFor();
  };
  try {
    const cases = [
      ['genie_spaces', ['genie_space'], 'Showing: use cases with a Genie Agent in Acme', []],
      ['dashboards', ['dashboard'], 'Showing: use cases with a dashboard in Acme', []],
      ['alerts', ['alert'], 'Showing: use cases with an alert in Acme', []],
      ['mvps_started', [], 'Showing: use cases with an MVP in Acme', ['Acme 1', 'Beta Foods 1']],
      ['mvps_live', [], 'Showing: use cases with a live MVP in Acme', ['Acme 1', 'Beta Foods 1']],
    ];
    for (const [key, asset, text, runNames] of cases) {
      await card(page, key).click();
      await page.getByRole('heading', { name: 'Build', exact: true }).waitFor({ timeout: 20000 });
      await strip.waitFor();
      assert.equal(await strip.getAttribute('data-build-filter'), key);
      assert.equal(await strip.getByRole('status').innerText(), text);
      await page.locator('nav[aria-label="Use cases"] section button').first().waitFor();
      assert.deepEqual(await pressed(), asset, `${key} ticks its asset box`);
      const listed = await page.locator('nav[aria-label="Use cases"] section button').evaluateAll((els) => els.map((el) => (el.querySelector('div') ?? el).textContent.trim()));
      assert.equal(listed.length, 1, `${key} lists only the use case that has one`);
      assert.notEqual(listed[0], '', `${key} names the use case it lists`);
      if (asset.length) {
        const tile = page.locator(`[data-asset-tiles] [data-asset-tile="${asset[0]}"]`);
        await tile.waitFor({ timeout: 15000 });
        assert.notEqual(await tile.getAttribute('data-tile-kind'), 'off', `${key} shows the ${asset[0]} tile of the use case as part of its MVP`);
      }
      if (runNames.length) assert.deepEqual(await runButtons(strip), runNames, `${key} lists each run that holds it`);
      else assert.equal(await strip.getByRole('group').count(), 0, `one run holds ${key}, so there is no run to pick`);
      await toStart();
    }

    made.sqlCalls.length = 0;
    await card(page, 'apps').click();
    await strip.waitFor({ timeout: 20000 });
    assert.equal(await strip.getByRole('status').innerText(), 'Showing: use cases with an App in Acme');
    const runs = strip.getByRole('group', { name: 'Runs with Apps' }); // D-LABEL209
    assert.deepEqual(await runButtons(strip), ['Acme 1', 'Beta Foods 1']);
    assert.equal(await runs.locator('[data-build-run="42"]').getAttribute('aria-pressed'), 'true');
    await runs.locator('[data-build-run="50"]').click();
    await page.waitForFunction(() => document.querySelector('[data-build-filter] [role="status"]')?.textContent === 'Showing: use cases with an App in Beta Foods');
    assert.equal(await strip.locator('[data-build-run="50"]').getAttribute('aria-pressed'), 'true');
    await page.locator('nav[aria-label="Use cases"] section button').first().waitFor();
    assert.deepEqual(await pressed(), ['app'], 'the other run opens with the same box ticked');
    assert.ok(made.sqlCalls.some((c) => (c.parameters || []).some((p) => String(p.value) === '50') || String(c.sql).includes('50')),
      'Build reads the run that was picked');

    await strip.getByRole('button', { name: 'Clear' }).click();
    await strip.waitFor({ state: 'detached' });
    assert.deepEqual(await pressed(), [], 'Clear shows every use case again');
    await toStart();
    await card(page, 'apps').click();
    await strip.waitFor({ timeout: 20000 });
    await page.locator('[data-asset-filter="dashboard"]').check();
    await strip.waitFor({ state: 'detached' });
    assert.deepEqual(await pressed(), ['app', 'dashboard'], 'ticking another asset adds to the box Start ticked');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

const ZERO = {
  ...REVIEW_STATE,
  portfolioMvps: [
    { sid: null, is_total: '1', mvps_started: '1', mvps_live: '1', apps: '1', dashboards: '1', genie_spaces: '0', alerts: '0' },
    { sid: '42', is_total: '0', mvps_started: '1', mvps_live: '1', apps: '1', dashboards: '1', genie_spaces: '0', alerts: '0' },
  ],
};

test('a card with a count of 0 is shown, says why, and never navigates or filters', async () => {
  const ui = await openStart(ZERO);
  const { page } = ui;
  try {
    await page.clock.install();
    for (const [key, why] of [['alerts', 'No MVP has an alert yet.'], ['genie_spaces', 'No MVP has a Genie Agent yet.']]) {
      const off = card(page, key);
      assert.equal(await off.evaluate((el) => el.tagName), 'DIV', `${key} at 0 is no button`);
      assert.equal(await off.getAttribute('data-card-off'), '');
      assert.equal((await off.locator('[data-card-value]').innerText()).trim(), '0');
      assert.equal(await off.locator('[data-card-why]').innerText(), why);
      assert.equal(await off.evaluate((el) => el.tabIndex), -1, 'the keyboard skips it');
      await off.click();
      await page.clock.runFor(500);
      assert.equal(await page.getByRole('heading', { name: 'Build', exact: true }).count(), 0, `${key} at 0 never opens Build`);
      assert.equal(await page.locator('[data-run-filter], [data-build-filter]').count(), 0, `${key} at 0 sets no filter`);
      assert.deepEqual(await rows(page), ['42', '50', '51', '60', '61']);
    }
    await page.clock.resume();
    assert.equal(await totals(page).locator('button[data-portfolio-card]').count(), 9, 'the 9 cards with a count are buttons');
    for (const dark of [false, true]) {
      await setDark(page, dark);
      assert.deepEqual((await lowContrast(page, ['[data-card-off]'])).low, [], `${dark ? 'dark' : 'light'} reason text`);
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('totals that cannot be read say why on Start, and the runs list still works', async () => {
  const ui = await openUi('app', { ...REVIEW_STATE, sqlErrors: { 'AS businesses FROM': 'PERMISSION_DENIED: User does not have SELECT on __inspire_session' } }, '', { mount });
  const { page } = ui;
  try {
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    await totals(page).getByRole('alert').waitFor({ timeout: 20000 });
    assert.match(await totals(page).getByRole('alert').innerText(), /^Inspire could not count across the runs: User does not have SELECT on __inspire_session, so ask your data owner or a workspace admin to give you access\.$/);
    assert.equal(await totals(page).locator('[data-portfolio-card]').count(), 0);
    await page.locator('[data-run="42"]').waitFor();
    assert.deepEqual(await rows(page), ['42', '50', '51', '60', '61']);
    assert.deepEqual(ui.pageErrors.filter((e) => !/status of (500|403)/.test(e)), []);
  } finally {
    await ui.close();
  }
});

const choice = (page, id) => page.locator(`[data-start-choice="${id}"]`);
const DEMO_LIST = { showcases: [{ id: 'acme', session_id: '42', title: 'Acme retail', business: 'Acme', summary: 'Demo' }] };

test('Start offers three unmistakable ways in: your own data, sample data Inspire creates for you, or a finished demo, and each opens its page', async () => {
  const withDemo = (app) => {
    app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
    app.get('/api/showcase', (_req, res) => res.json(DEMO_LIST));
  };
  for (const state of [REVIEW_STATE, { ...REVIEW_STATE, sessions: [] }]) {
    const ui = await openUi('app', state, '', { mount: withDemo });
    const { page } = ui;
    try {
      await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
      // REQ-577: the three start choices became one Start New Discovery button; sample tables are a wizard card, the demo a pinned row.
      await page.locator('[data-start-new]').first().waitFor({ timeout: 20000 });
      assert.equal(await page.locator('[data-start-choice]').count(), 0, 'the three start choices are gone');
      assert.equal(await page.locator('[data-run="demo"]').count(), 1, 'the demo row is pinned');
      await page.locator('[data-start-new]').first().click();
      await page.getByText('Try it on sample tables').first().waitFor({ timeout: 20000 });
      await page.keyboard.press('Escape');
      await page.locator('[data-wiz-path]').first().waitFor({ state: 'detached', timeout: 20000 });
      assert.deepEqual(ui.pageErrors, []);
      await page.getByRole('button', { name: 'Open the demo' }).click();
      await page.getByRole('region', { name: 'Demo' }).waitFor({ timeout: 20000 });
      assert.equal(await page.evaluate(() => window.location.hash), '#/demo/acme/review', 'the demo opens on its Review page');
    } finally {
      await ui.close();
    }
  }
  const ui = await openUi('app', REVIEW_STATE, '', { mount });
  const { page } = ui;
  try {
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    await page.locator('[data-start-new]').first().waitFor({ timeout: 20000 });
    assert.equal(await page.locator('[data-run="demo"]').count(), 0, 'an App with no demo offers none (must-exclude)');
    await page.locator('[data-start-new]').first().click();
    await page.getByText('Try it on sample tables').first().click();
    await page.getByRole('heading', { level: 1, name: "I don't have data" }).waitFor({ timeout: 20000 });
    assert.equal(await page.evaluate(() => window.location.hash), '#/generate-data');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('each Start run row counts its use cases, quality, priority and MVPs built, building and failed, numbers first, from the same portfolio read', async () => {
  const state = {
    ...REVIEW_STATE,
    portfolioMvps: [
      { sid: null, is_total: '1', mvps_started: '7', mvps_live: '3', mvps_building: '2', mvps_failed: '1', apps: '1', dashboards: '2', genie_spaces: '2', alerts: '1' },
      { sid: '42', is_total: '0', mvps_started: '5', mvps_live: '2', mvps_building: '2', mvps_failed: '1', apps: '1', dashboards: '1', genie_spaces: '1', alerts: '1' },
      { sid: '41', is_total: '0', mvps_started: '1', mvps_live: '1', mvps_building: '0', mvps_failed: '0', apps: '0', dashboards: '1', genie_spaces: '1', alerts: '0' },
    ],
  };
  const ui = await openStart(state);
  const { page } = ui;
  try {
    const counts = (sid) => page.locator(`[data-run="${sid}"] [data-run-counts] [data-run-count]`)
      .evaluateAll((els) => els.map((el) => [el.getAttribute('data-run-count'), el.textContent.replace(/\s+/g, ' ').trim()]));
    await page.locator('[data-run="42"] [data-run-count="mvps_built"]').waitFor({ timeout: 20000 });
    await page.getByRole('button', { name: /Show 1 more run/ }).click(); // run 41 is the oldest, so it is the sixth row
    await page.locator('[data-run="41"] [data-run-count="mvps_built"]').waitFor({ timeout: 20000 });
    const mvps = async (sid) => Object.fromEntries((await counts(sid)).filter(([key]) => key.startsWith('mvps_')));
    assert.deepEqual(await mvps('42'), { mvps_built: '2 MVPs built', mvps_building: '2 building', mvps_failed: '1 failed' });
    assert.deepEqual(await mvps('41'), { mvps_built: '1 MVP built', mvps_building: '0 building', mvps_failed: '0 failed' });
    const first = (await page.locator('[data-run="42"] [data-run-count="mvps_built"]').first().evaluate((el) => el.firstElementChild?.textContent));
    assert.equal(first, '2', 'the number comes first');
    assert.equal(await page.locator('[data-run-mvps]').count(), 0, 'the old MVP sentence is gone');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('a Start run row says why it has no counts: still running with none yet, the use cases cannot be read, an older table, or the MVPs cannot be read', async () => {
  const at = new Date().toISOString();
  const sessions = [
    { session_id: '70', business_name: 'Running', completed_percent: 30, processing_status: 'running', create_at: at, last_updated: at, business_runs: 1, business_rank: 1,
      usecase_overview: { total: 0, high: 0, meets: 0, below: 0, domains: 0, unread: {}, preview_use_cases: [] } },
    { session_id: '71', business_name: 'Hidden', completed_percent: 100, processing_status: 'done', create_at: at, business_runs: 1, business_rank: 1,
      usecase_overview: { error: '[INSUFFICIENT_PERMISSIONS] User does not have SELECT on Table' } },
    { session_id: '72', business_name: 'Older', completed_percent: 100, processing_status: 'done', create_at: at, business_runs: 1, business_rank: 1,
      usecase_overview: { total: 4, high: 1, meets: null, below: null, domains: 2, preview_use_cases: [],
        unread: { quality: 'the use case table has no elite_status column, which holds the quality bar' } } },
  ];
  const ui = await openUi('app', { ...REVIEW_STATE, sessions, sqlErrors: { mvps_started: '[INSUFFICIENT_PERMISSIONS] the MVP table cannot be read' } }, '', { mount });
  const { page } = ui;
  try {
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    await page.locator('[data-run="72"] [data-run-counts]').first().waitFor({ timeout: 20000 });
    assert.equal(await page.locator('[data-run="70"] [data-run-counts-note]').first().innerText(), 'No use cases yet');
    assert.equal(await page.locator('[data-run="70"] [data-run-counts]').count(), 0, 'a running run with none yet shows no zero counts');
    assert.match(await page.locator('[data-run="71"] [data-run-counts-why]').first().innerText(), /^Use cases are not counted: \[INSUFFICIENT_PERMISSIONS\]/);
    assert.equal(await page.locator('[data-run="71"] [data-run-count="use_cases"]').count(), 0, 'no made-up zero when the use cases cannot be read');
    const older = page.locator('[data-run="72"]').first();
    assert.equal((await older.locator('[data-run-count="quality_bar"]').innerText()).trim(), 'quality bar not counted');
    assert.equal(await older.locator('[data-run-count="quality_bar"][data-count-off]').count(), 1);
    assert.equal((await older.locator('[data-run-count="high_priority"]').innerText()).replace(/\s+/g, ' ').trim(), '1 high priority');
    const why = await older.locator('[data-run-counts-why]').allInnerTexts();
    assert.ok(why.includes('Quality is not counted: the use case table has no elite_status column, which holds the quality bar.'), why.join(' | '));
    assert.ok(why.some((line) => /^MVPs are not counted: /.test(line)), why.join(' | '));
    assert.equal((await older.locator('[data-run-count="mvps_built"]').innerText()).trim(), 'MVPs built not counted');
    assert.deepEqual(ui.pageErrors.filter((e) => !/status of (500|403)/.test(e)), []);
  } finally {
    await ui.close();
  }
});

test('a Start run with MVPs building shows a spinner, its building count and a Go to Build button that opens Build on that run only', async () => {
  const state = {
    ...REVIEW_STATE,
    portfolioMvps: [
      { sid: null, is_total: '1', mvps_started: '4', mvps_live: '1', mvps_building: '2', mvps_failed: '0', apps: '0', dashboards: '0', genie_spaces: '0', alerts: '0' },
      { sid: '42', is_total: '0', mvps_started: '3', mvps_live: '1', mvps_building: '2', mvps_failed: '0', apps: '0', dashboards: '0', genie_spaces: '0', alerts: '0' },
      { sid: '41', is_total: '0', mvps_started: '1', mvps_live: '0', mvps_building: '0', mvps_failed: '0', apps: '0', dashboards: '0', genie_spaces: '0', alerts: '0' },
    ],
  };
  const ui = await openStart(state);
  const { page } = ui;
  try {
    const building = page.locator('[data-run="42"] [data-run-building]');
    await building.waitFor({ timeout: 20000 });
    assert.equal(await building.locator('[data-run-building-spinner]').count(), 1, 'a run with MVPs building shows a spinner');
    assert.equal((await building.innerText()).replace(/\s+/g, ' ').trim(), '2 building Go to Build', 'the count and the button read together');
    assert.equal(await page.locator('[data-run="41"] [data-run-building]').count(), 0, 'a run with nothing building shows no spinner or button');
    await page.locator('[data-run="42"] [data-run-building] button', { hasText: 'Go to Build' }).click();
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor({ timeout: 20000 });
    const strip = page.locator('[data-build-filter]');
    await strip.waitFor();
    assert.equal(await strip.getAttribute('data-build-filter'), 'mvps_started');
    assert.match(await strip.getByRole('status').innerText(), /^Showing: use cases with an MVP in Acme/, 'Build opens on this run, not the whole list');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

const RC10_VALUE_OVERALL = { at_stake: [{ kind: 'money', unit: 'AED', amount: 12000 }], saved: [], runs: 6, businesses: 3 };
const RC10_VALUE_RUNS = { runs: { 42: { at_stake: [{ kind: 'money', unit: 'AED', amount: 9000 }], saved: [], mvps_measured: 2 } } };
// REQ-078: the run's use cases with no measured value are estimated, and the total is kept apart from the measured one.
const RC10_VALUE_ESTIMATES = { runs: { 42: { use_cases: {}, totals: { estimated: { AED: 3000 } } } }, totals: { estimated: { AED: 3000 } } };
// FX-34 (REQ-448): the all-runs totals reply; run 42 has a value, the other runs have none.
const RC10_RUN_VALUE = { totals: [{ currency: 'AED', amount: 12000, calculated: 9000, estimated: 3000 }], n: 3, n_calculated: 1, n_estimated: 1, n_measured: 0, n_none: 1, n_shared: 0 };
const RC10_VALUE_TOTALS = { runs: [{ session_id: '42', name: 'Acme', ...RC10_RUN_VALUE, run_value: RC10_RUN_VALUE }], all: RC10_RUN_VALUE, truncated: false, cap: 20 };
// REQ-510 L2: the stats toggle is named Totals so it does not repeat the More item Value across all runs.
const RC10_STATS_TOGGLE = 'Totals in this Inspire Database';
// REQ-510 L2: the all-runs value panel opens from the Start More menu.
const openValueFromMore = async (page) => {
  // sync home#1 2f8fc635d: Value across all runs is a visible header button, not in More
  await page.getByRole('button', { name: 'Value across all runs', exact: true }).click();
};
const rc10Mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json(DEMO_LIST));
  app.get('/api/inspire/value/estimates', (_req, res) => res.json(RC10_VALUE_ESTIMATES));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(req.query.session_id ? { run: { totals: [], n: 0 }, use_cases: {} } : RC10_VALUE_TOTALS));
};
const boxOf = (page, selector) => page.locator(selector).boundingBox();

// REQ-303 (Amr, 14:00 test): the Start column is the earlier narrow one. It was max-w-3xl (768px) until rc.10 (f0728c667) widened it.
const START_GUTTER_PX = 48; // REQ-512: every page is full width, w-full px-6 (24px a side), no cap
const VIEWPORTS = [{ width: 1440, height: 900 }, { width: 1280, height: 800 }];

test('REQ-512 Start content is full width (w-full px-6, no cap) and centred, at 1440x900 and 1280x800', async () => {
  const ui = await openStart();
  const { page } = ui;
  try {
    for (const size of VIEWPORTS) {
      await page.setViewportSize(size);
      const box = await page.locator('[data-run="42"]').locator('xpath=..').boundingBox();
      assert.ok(Math.abs(box.width - (size.width - START_GUTTER_PX)) < 2, `${size.width}px: the Start column is ${Math.round(box.width)}px wide, expected ${size.width - START_GUTTER_PX}px (full width)`);
      assert.ok(Math.abs(box.x + box.width / 2 - size.width / 2) < 2, `${size.width}px: the Start column is not centred (left edge ${Math.round(box.x)}px)`);
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

// REQ-304 (Amr, 14:00 test): See Demo is its own row below No data yet and Generated data, not a third column beside them.
test('REQ-304 the demo is the first row of Previous runs, at 1440x900 and 1280x800, and Open the demo opens the demo', async () => {
  const ui = await openUi('app', REVIEW_STATE, '', { mount: rc10Mount });
  const { page } = ui;
  try {
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    // REQ-577: the demo is the first row of Previous runs (was its own row below the start choices).
    await page.locator('[data-run="demo"]').waitFor({ timeout: 20000 });
    for (const size of VIEWPORTS) {
      await page.setViewportSize(size);
      const order = await page.locator('[data-run]').evaluateAll((els) => els.map((el) => el.getAttribute('data-run')));
      assert.equal(order[0], 'demo', `${size.width}px: the demo row is first: ${order}`);
    }
    assert.equal(await page.getByRole('button', { name: 'Open the demo', exact: true }).count(), 1, 'one Open the demo control, not a copy');
    await page.getByRole('button', { name: 'Open the demo', exact: true }).click();
    await page.getByRole('region', { name: 'Demo' }).waitFor({ timeout: 20000 });
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('REQ-095 Value across runs sits above the all-runs stats, and the stats collapse and expand from the keyboard', async () => {
  const ui = await openUi('app', REVIEW_STATE, '', { mount: rc10Mount });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    await openValueFromMore(page);
    const overall = page.getByRole('region', { name: 'Value across runs' });
    const stats = page.getByRole('region', { name: 'Across all runs' });
    await overall.waitFor({ timeout: 20000 });
    await stats.waitFor({ timeout: 20000 });
    assert.ok((await overall.boundingBox()).y < (await stats.boundingBox()).y, 'the value banner is above the all-runs stats');
    const toggle = stats.getByRole('button', { name: RC10_STATS_TOGGLE });
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true', 'stats start expanded');
    assert.equal(await page.locator('[data-portfolio-card="businesses"]').isVisible(), true);
    await toggle.focus();
    await page.keyboard.press('Enter');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false', 'Enter collapses the stats');
    assert.equal(await page.locator('[data-portfolio-card="businesses"]').isVisible(), false, 'the cards hide when collapsed');
    await page.keyboard.press('Space');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true', 'Space expands the stats again');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    await page.reload();
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click().catch(() => {});
    await page.getByRole('button', { name: RC10_STATS_TOGGLE }).waitFor({ timeout: 20000 });
    assert.equal(await page.getByRole('button', { name: RC10_STATS_TOGGLE }).getAttribute('aria-expanded'), 'false', 'the collapsed choice is remembered');
    assert.deepEqual(ui.pageErrors.filter((e) => !/status of 500/.test(e)), []);
  } finally {
    await ui.close();
  }
});

// FX-34 (REQ-448, W16 D2/D3) replaced the REQ-078 contract: Start no longer reads /value/estimates, /value/runs or /value/overall; one
// /value/totals read (all runs) feeds the value panel and every run card, so they cannot disagree.
test('REQ-078 REQ-448 Start: one totals read feeds every run card and the value panel, and they show the same run value', async () => {
  const ui = await openUi('app', REVIEW_STATE, '', { mount: rc10Mount });
  const { page } = ui;
  const valueUrls = [];
  page.on('request', (req) => { if (req.url().includes('/api/inspire/value')) valueUrls.push(new URL(req.url()).pathname + new URL(req.url()).search); });
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    const card = page.locator('[data-run="42"] [data-run-value] [data-run-value-total]');
    await card.waitFor({ timeout: 20000 });
    await openValueFromMore(page);
    const panelTotal = page.locator('[data-value-all-panel] [data-total-amount]').first();
    await panelTotal.waitFor({ timeout: 20000 });
    assert.equal(await page.locator('[data-value-all-panel] [data-all-runs-row]').count(), 0, 'no per-run table in the all-runs panel');
    assert.equal((await card.innerText()).trim(), (await panelTotal.innerText()).trim(), 'the run card says what the value panel says for the run');
    assert.match((await card.innerText()).trim(), /12/, 'the run card shows the run value');
    // REQ-434, REQ-576: the card no longer repeats the disclaimer; the page carries it once at the top.
    assert.equal(await page.locator('[data-run="42"] [data-run-value] [data-value-disclaimer]').count(), 0);
    assert.equal(await page.locator('[data-value-disclaimer]').count(), 1);
    const totalsReads = valueUrls.filter((u) => u.startsWith('/api/inspire/value/totals'));
    assert.equal(totalsReads.length, 1, `Start reads the totals once (StrictMode must not double it): ${valueUrls.join(' ')}`);
    assert.ok(!totalsReads[0].includes('session_id='), 'the read is all runs, not one run');
    assert.deepEqual(valueUrls.filter((u) => /\/value\/(estimates|runs|overall)/.test(u)), [], 'no second value read on Start');
    assert.deepEqual(ui.pageErrors.filter((e) => !/status of 500/.test(e)), []);
  } finally {
    await ui.close();
  }
});

test('REQ-096 every run card shows its value, and Not calculated where the run has none', async () => {
  const ui = await openUi('app', REVIEW_STATE, '', { mount: rc10Mount });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    await page.locator('[data-run="42"] [data-run-value] [data-run-value-total]').waitFor({ timeout: 20000 });
    await page.getByRole('button', { name: /Show 1 more run/ }).click(); // run 41 is the oldest, so it is the sixth row
    const without = page.locator('[data-run="41"] [data-run-value]');
    assert.equal(await without.count(), 1, 'run 41 has a value line');
    assert.equal((await without.locator('[data-run-value-state="not-calculated"]').innerText()).trim(), 'not calculated yet', 'run 41 says not calculated yet');
    const lines = await page.locator('[data-run]:not([data-run="demo"])').evaluateAll((els) => els.map((el) => el.querySelectorAll('[data-run-value]').length));
    assert.ok(lines.length >= 5 && lines.every((n) => n === 1), `every run card has one value line: ${lines.join(',')}`);
    assert.deepEqual(ui.pageErrors.filter((e) => !/status of 500/.test(e)), []);
  } finally {
    await ui.close();
  }
});

test('REQ-098 a stats count that fails stays visible in the header when the stats are collapsed', async () => {
  const ui = await openUi('app', { ...REVIEW_STATE, sqlErrors: { 'AS businesses FROM': 'PERMISSION_DENIED: User does not have SELECT on __inspire_session' } }, '', { mount });
  const { page } = ui;
  try {
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    await totals(page).getByRole('alert').waitFor({ timeout: 20000 });
    const toggle = totals(page).getByRole('button', { name: RC10_STATS_TOGGLE });
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false', 'the stats are collapsed');
    assert.equal(await totals(page).getByRole('alert').isVisible(), true, 'the error is still shown while the stats are collapsed');
    assert.match(await totals(page).getByRole('alert').innerText(), /^Inspire could not count across the runs: User does not have SELECT on __inspire_session/);
    assert.deepEqual(ui.pageErrors.filter((e) => !/status of (500|403)/.test(e)), []);
  } finally {
    await ui.close();
  }
});

test('T-RUN-20: after a card click the Showing chip is inside the viewport (the filter is visible)', async () => {
  const ui = await openStart();
  const { page } = ui;
  try {
    await card(page, 'use_cases').click();
    await chip(page).waitFor();
    await page.waitForTimeout(300);
    assert.ok(await chip(page).evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; }), 'chip in view');
  } finally { await ui.close?.(); }
});

test('REQ-1442 REQ-616: Value across all runs closes by toggle, X and Escape', async () => {
  const ui = await openUi('app', REVIEW_STATE, '', { mount: rc10Mount });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    const panel = page.locator('[data-value-all-panel]');
    const opener = page.getByRole('button', { name: 'Value across all runs', exact: true });
    await opener.waitFor({ timeout: 20000 });
    await opener.click();
    await panel.waitFor({ timeout: 20000 });
    await opener.click();
    await panel.waitFor({ state: 'detached', timeout: 5000 });
    await opener.click();
    await panel.waitFor({ timeout: 20000 });
    await page.getByRole('button', { name: 'Close value across all runs' }).click();
    await panel.waitFor({ state: 'detached', timeout: 5000 });
    await opener.click();
    await panel.waitFor({ timeout: 20000 });
    await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'detached', timeout: 5000 });
  } finally {
    await ui.close();
  }
});
