// REQ-608 lane 3 (ui_flow_audit/lanes.md "## Lane 3"): Start wizard steps of option A (Runs, Scope/Data, Your use cases) and the Start page (ChoosePage).
// One assertion per finding id, written before the fix; each checks the TO state. Ids marked ALREADY pass on the base (rc11 d136a041b).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { DOMAINS, HUBS } from './d5RunPlannerFixtures.mjs';

test.after(closeBrowser);

const PROBE = fs.readFileSync(path.join(os.homedir(), '.claude/skills/ui-flow-review/probe.js'), 'utf8');
const probe = async (page) => JSON.parse(await page.evaluate(PROBE));
// The step is mounted alone (no dialog), so the dialog-height check belongs to the shell lane; the rest of the probe runs here.
const clean = (r, label) => {
  assert.deepEqual(r.hiddenChoices, [], `${label}: hiddenChoices`);
  assert.deepEqual(r.plainChoices, [], `${label}: plainChoices`);
  assert.deepEqual(r.smallTargets, [], `${label}: smallTargets`);
  assert.deepEqual(r.lowContrast, [], `${label}: lowContrast`);
  assert.ok(r.primaries <= 1, `${label}: one filled primary per view, saw ${r.primaries}`);
};
const initWith = (draft, props = {}) => ({ init: (page) => page.addInitScript(([d, p]) => { window.__WIZ_DRAFT__ = d; window.__WIZ_PROPS__ = p; }, [draft, props]) });

// ---- Runs step ----
const openRuns = () => openUi('wizStep', {}, '&step=runsPlan', initWith({ path: 'discover', domains: DOMAINS, hubs: HUBS }));

test('RunsPlanStep: proposal#8 text mode, proposal#9 one reorder control, proposal#11/docs#14 merge on the run row, proposal#12/#13 ALREADY', async () => {
  const ui = await openRuns();
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="runsPlan"]');
    await step.waitFor({ timeout: 15000 });
    const rows = step.locator('[data-run-row]');
    // proposal#8: the checkbox stays; "Runs now" / "Waits" is plain text, not a pill
    assert.equal(await rows.first().locator('input[type="checkbox"]').count(), 1);
    const mode = rows.nth(2).locator('[data-run-mode]');
    assert.equal(await mode.innerText(), 'Runs now');
    assert.equal(await mode.evaluate((e) => getComputedStyle(e).borderTopWidth), '0px', 'proposal#8: text, not a bordered pill');
    // proposal#9: drag plus Alt+Up/Down on the handle; no Up/Down buttons
    assert.match((await rows.first().locator('[data-run-handle]').getAttribute('aria-keyshortcuts')) || '', /Alt\+ArrowUp/, 'proposal#9');
    assert.equal(await step.getByRole('button', { name: /^(move )?(up|down)$/i }).count(), 0);
    // proposal#11, docs#14: the merge link sits inside the info block of the run it merges
    const offer = rows.nth(5).locator('[data-run-info] [data-merge-offer]'); // REQ-648: Facilities (weakest fit) is the last run
    assert.equal(await offer.count(), 1, 'docs#14: merge inside the run row info');
    assert.ok((await offer.boundingBox()).height < 32, 'proposal#11: one line, not a block');
    // proposal#12 superseded by REQ-648: runs rank by business fit (Orders first, Finance third); proposal#13 (ALREADY): the count lives in the shell footer, not in the step
    assert.match(await rows.nth(0).innerText(), /1\.\s*Orders/);
    assert.match(await rows.nth(2).innerText(), /3\.\s*Finance/);
    assert.ok(!/\d+ runs? now/i.test(await step.innerText()), 'proposal#13: no count line in the step');
    // docs#15: heading matches the stepper
    assert.equal(await step.getByRole('heading', { name: 'Runs to start' }).count(), 1, 'docs#15');
    clean(await probe(page), 'runs');
  } finally { await ui.close(); }
});

test('RunsPlanStep: proposal#23/docs#12 run chips instead of selects, docs#13 left-out collapses to a count with View', async () => {
  const ui = await openRuns();
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="runsPlan"]');
    await step.waitFor({ timeout: 15000 });
    await step.locator('[data-run-row]').first().locator('summary').click();
    const row = step.locator('[data-run-table-row]').first();
    await row.waitFor();
    assert.equal(await step.locator('select').count(), 0, 'B5: no select in the Runs step');
    assert.equal(await step.getByRole('button', { name: 'Sort by Description', exact: true }).count(), 0, 'docs#16: no Description column when every comment is empty');
    const chips = row.locator('button[data-run-chip]');
    assert.equal(await chips.count(), 5, 'docs#12: one chip per other run');
    assert.match(await chips.first().innerText(), /^→ /);
    await row.getByRole('button', { name: /^Exclude/ }).click();
    const left = step.locator('[data-left-out]');
    await left.waitFor();
    assert.match(await left.innerText(), /Left out: 1 table/);
    assert.equal(await left.locator('[data-left-out-row]').count(), 0, 'docs#13: collapsed');
    const view = left.getByRole('button', { name: 'View' });
    assert.equal(await view.getAttribute('aria-expanded'), 'false');
    await view.click();
    assert.equal(await left.locator('[data-left-out-row]').count(), 1);
    const include = left.locator('[data-left-out-row] button[data-run-chip]');
    assert.equal(await include.count(), 6, 'docs#12: Include chip per run, run name as text');
    await include.first().click();
    await page.waitForFunction(() => !document.querySelector('[data-left-out]'));
  } finally { await ui.close(); }
});

// ---- Data / Scope ----
const world = (app) => {
  app.get('/api/catalogs', (_req, res) => res.json({ catalogs: [{ name: 'alpha', readable: true, inspire_readable: true }, { name: 'gamma', readable: true, inspire_readable: true }], truncated: false }));
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'alpha', schemas: 1, tables: 3 }, { name: 'gamma', schemas: 2, tables: 5 }] }));
};

test('ScopeStep: docs#11 two icon cards, list opens under the chosen card; proposal#5 and docs#10 ALREADY', async () => {
  const ui = await openUi('wizStep', {}, '&step=data', { mount: world, ...initWith({ dataChoice: 'find' }) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="data"]');
    const group = step.getByRole('radiogroup', { name: 'Catalog scope' });
    await group.waitFor({ timeout: 15000 });
    const whole = group.getByRole('radio', { name: /The whole Unity Catalog/ });
    const some = group.getByRole('radio', { name: /Choose catalogs/ });
    assert.equal(await whole.getAttribute('aria-checked'), 'true');
    assert.equal(await group.locator('svg').count() >= 2, true, 'icons');
    assert.equal(await step.locator('[data-wiz-scope-catalog]').count(), 0);
    await some.click();
    assert.equal(await some.getAttribute('aria-checked'), 'true');
    const list = step.locator('[data-wiz-scope-advanced]');
    await list.locator('[data-wiz-scope-catalog]').first().waitFor();
    const cardBox = await some.boundingBox(); const listBox = await list.boundingBox();
    assert.ok(listBox.y >= cardBox.y + cardBox.height - 1, 'list opens under the chosen card');
    await whole.click();
    assert.equal(await step.locator('[data-wiz-scope-catalog]').count(), 0);
    // docs#10 (ALREADY): the business field is not on this step
    assert.equal(await step.locator('input[type="text"], input:not([type])').count(), 0);
    clean(await probe(page), 'scope');
  } finally { await ui.close(); }
});

test('DataStep: proposal#5 ALREADY one sticky selection bar with counts, a one-line warning and Why?', async () => {
  const dataWorld = (app) => {
    world(app);
    app.get('/api/catalogs/:catalog/schemas', (req, res) => res.json({ schemas: [{ name: 'sales', full_name: `${req.params.catalog}.sales`, readable: true, inspire_readable: true }] }));
    app.get('/api/tables/:catalog/:schema', (req, res) => res.json({ tables: [{ name: 'orders', full_name: `${req.params.catalog}.${req.params.schema}.orders`, readable: true }], count: 1, metric_views: [] }));
  };
  const ui = await openUi('wizStep', {}, '&step=data', { mount: dataWorld, ...initWith({ dataChoice: 'choose', chosen: ['alpha'] }, { count: 40 }) });
  const { page } = ui;
  try {
    const bar = page.locator('[data-wiz-selection]');
    await bar.waitFor({ timeout: 15000 });
    assert.match(await bar.locator('[data-wiz-selection-counts]').innerText(), /1 catalog/);
    assert.equal(await bar.getByRole('button', { name: 'Why?' }).count(), 1);
    assert.equal(await page.locator('[data-wiz-selection]').count(), 1);
    assert.equal(await bar.evaluate((e) => getComputedStyle(e).position), 'sticky');
  } finally { await ui.close(); }
});

// ---- Your use cases ----
test('MatchUseCasesStep: docs#17 says what is missing while the count is 0', async () => {
  const ui = await openUi('wizStep', {}, '&step=usecases', initWith({ path: 'match' }));
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="usecases"]');
    await step.waitFor({ timeout: 15000 });
    assert.equal(await step.getByText('Add at least one use case to continue').count(), 1, 'docs#17');
    await step.getByLabel('Your use cases', { exact: true }).fill('Forecast demand: predict units');
    assert.equal(await step.getByText('Add at least one use case to continue').count(), 0);
    clean(await probe(page), 'usecases');
  } finally { await ui.close(); }
});

// ---- Start page (ChoosePage) ----
const ago = (ms) => new Date(Date.now() - ms).toISOString();
const uc = (n) => Array.from({ length: n }, (_, i) => `Use case ${i + 1}`);
const mk = (sid, name, extra = {}, n = 4) => ({ session_id: sid, business_name: name, completed_percent: 100, processing_status: 'done', create_at: ago(60000 * Number(sid)), completed_on: ago(60000 * Number(sid)),
  business_runs: 1, business_rank: 1, usecase_overview: { total: n, high: 1, meets: 2, below: n - 2, domains: 2, unread: {}, avg_inspire_score: 6, preview_use_cases: uc(2).map((t) => ({ Name: t })), use_case_titles: uc(n) }, ...extra });
const state = { sessions: [mk('81', 'Alpha Bakery'), mk('82', 'Beta Foods', {}, 3), mk('84', 'Delta Run', { completed_percent: 40, processing_status: 'running', completed_on: null, create_at: ago(30000) }, 0)],
  portfolioRuns: [{ runs: '3', businesses: '3' }] };
const value = (amount) => ({ totals: [{ currency: 'USD', amount, calculated: 0, estimated: amount }], n: 3, n_calculated: 0, n_estimated: 1, n_measured: 0, n_none: 0, n_shared: 0 });
const TOTALS = { runs: [{ session_id: '81', run_value: value(3.1e6) }], all: value(4.7e6), truncated: false, cap: 20 };
const mount = (app) => app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));

test('ChoosePage: home#1 header actions visible, home#2 Open run per row, home#10 date and count, home#11 n of m steps, home#17 demo sub-line gone, proposal#19/docs#18 ALREADY one primary', async () => {
  const ui = await openUi('choose', state, '&demo=1', { mount });
  const { page } = ui;
  try {
    await page.locator('[data-run="81"]').waitFor({ timeout: 20000 });
    // home#1: each action is a visible button in the header row; the overflow menu is gone
    const header = page.locator('h1').first().locator('xpath=ancestor::*[self::div][2]');
    assert.equal(await page.getByRole('button', { name: 'View all runs' }).isVisible(), true, 'home#1 View all runs');
    assert.equal(await page.getByRole('button', { name: 'Value across all runs' }).isVisible(), true, 'home#1 Value');
    assert.equal(await page.getByRole('button', { name: 'More', exact: true }).count(), 0, 'home#1 no page overflow');
    void header;
    // home#2: a visible "Open run" button per row; More keeps the secondary actions
    for (const sid of ['81', '82', '84']) assert.equal(await page.locator(`[data-run="${sid}"]`).getByRole('button', { name: 'Open run' }).isVisible(), true, `home#2 ${sid}`);
    // home#10: the row is labelled by date and use-case count (REQ-630/633 23a1218c0: the count moved from the meta line to the [data-run-stats] line under it)
    assert.match(await page.locator('[data-run="81"] [data-run-meta], [data-run="81"] [data-run-stats]').allInnerTexts().then((t) => t.join(' ')), /4 use cases/, 'home#10');
    assert.match(await page.locator('[data-run="82"] [data-run-meta], [data-run="82"] [data-run-stats]').allInnerTexts().then((t) => t.join(' ')), /3 use cases/);
    // home#11: n of m steps next to the bar
    assert.match(await page.locator('[data-run="84"]').innerText(), /step \d of 8/i, 'home#11');
    // home#17: the demo row keeps the pill, drops the sub-line
    const demo = page.locator('[data-run="demo"]');
    assert.equal(await demo.locator('[data-run-demo-badge]').count(), 1);
    assert.ok(!/A sample run on sample tables/.test(await demo.innerText()), 'home#17');
    // proposal#19 / docs#18 (ALREADY): one filled primary on the page
    assert.equal(await page.locator('[data-start-new][data-variant="primary"]').count(), 1);
    const r = await probe(page);
    assert.deepEqual(r.hiddenChoices.filter((h) => !/^menu: (More for|Download run) /.test(h)), [], 'home hiddenChoices'); // Amr option a: per-row "More for <run>" menus hold secondary actions only; REQ-632 f84dff0a1 adds the per-row "Download run <name>" menu
  } finally { await ui.close(); }
});

test('ChoosePage: proposal#19/docs#18 the empty-state header button is secondary, the empty-state one primary', async () => {
  const ui = await openUi('choose', { sessions: [] }, '', { mount });
  const { page } = ui;
  try {
    await page.locator('[data-runs-none]').waitFor({ timeout: 20000 });
    assert.equal(await page.locator('[data-start-new][data-variant="secondary"]').count(), 1);
    assert.equal(await page.locator('[data-start-new][data-variant="primary"]').count(), 1);
  } finally { await ui.close(); }
});

// RC11K5-K09-04 (T-WIZ-11): the previous-run list reads the same short list Start shows; the portfolio-wide read never answers here, and the step must still list the run.
test('MatchUseCasesStep: From a previous run lists the runs without waiting for the portfolio read (K09-04)', async () => {
  const mount = (app) => app.get('/api/inspire/sessions', (req, res) => (req.query.all === '1' ? undefined : res.json({ sessions: [{ session_id: '91', business_name: 'Delta Run', create_at: '2026-11-20T09:00:00Z' }] })));
  const ui = await openUi('wizStep', {}, '&step=usecases', { mount, ...initWith({ path: 'match' }) });
  try {
    const step = ui.page.locator('[data-wiz-step="usecases"]');
    await step.getByRole('button', { name: /From a previous run/ }).click();
    await step.getByRole('button', { name: /Delta Run/ }).waitFor({ timeout: 8000 });
    assert.equal(await step.getByText('Reading your runs...').count(), 0);
  } finally { await ui.close(); }
});
