// REQ-608 S7 chunk 1: Monitor findings runs#12 (visible Stop), #13 (Start a new run when stopped), #14 (one Run again),
// #16 (failure choices in one row), #18 (neutral bar when stopped).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';
import { STUDIO_STATE } from './implementFixtures.js';

test.after(closeBrowser);

const MIN = 60 * 1000;
const ago = (ms) => new Date(Date.now() - ms).toISOString();
const RUNS = {
  live: { life_cycle_state: 'RUNNING', start_time: Date.now() - 30 * MIN, tasks: [] },
  stopped: { life_cycle_state: 'TERMINATED', result_state: 'CANCELED', start_time: Date.now() - 60 * MIN, end_time: Date.now() - MIN, tasks: [] },
  failed: { life_cycle_state: 'TERMINATED', result_state: 'FAILED', state_message: 'Workload failed', start_time: Date.now() - 60 * MIN, end_time: Date.now() - MIN, tasks: [] },
};
function open(kind) {
  const run = RUNS[kind];
  const mount = (app) => {
    app.get('/api/inspire/session', (_req, res) => res.json({ session: { session_id: '42', business_name: 'Acme Retail', completed_percent: 13,
      completed_on: null, last_updated: ago(MIN), processing_status: kind === 'live' ? 'processing' : 'done' } }));
    app.get('/api/inspire/steps', (_req, res) => res.json({ steps: [] }));
    app.get('/api/run/777/cancel', (_req, res) => res.json({ allowed: true }));
    app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: 'Inspire Discover', run_page_url: 'https://workspace.example.com/#job/1/run/777', ...run }));
  };
  return openUi('monitor', {}, '', { mount });
}
const hero = (page) => page.locator('[data-monitor-hero]').first();

test('runs#12 B5 D3: a running run shows an outlined destructive "Stop this run" in the header, not only in More', async () => {
  const ui = await open('live');
  try {
    const stop = hero(ui.page).getByRole('button', { name: 'Stop this run' });
    await stop.waitFor({ timeout: 15000 });
    assert.equal(await stop.getAttribute('data-variant'), 'danger');
    const more = ui.page.getByRole('button', { name: /^More$/ });
    if (await more.count()) await more.first().click();
    assert.equal(await ui.page.getByRole('menuitem', { name: 'Stop this run' }).count(), 0, 'not duplicated in More');
  } finally { await ui.close(); }
});

test('runs#13 G3: a stopped run has a primary "Start a new run" in the hero', async () => {
  const ui = await open('stopped');
  try {
    await ui.page.getByText('Stopped', { exact: true }).waitFor({ timeout: 15000 });
    assert.equal(await hero(ui.page).locator('button[data-variant="primary"]', { hasText: 'Start a new run' }).count(), 1);
  } finally { await ui.close(); }
});

test('runs#18 D2: the progress bar of a stopped run is neutral, not green', async () => {
  const ui = await open('stopped');
  try {
    await ui.page.getByText('Stopped', { exact: true }).waitFor({ timeout: 15000 });
    const cls = await ui.page.locator('[role="progressbar"] > div').getAttribute('class');
    assert.doesNotMatch(cls, /bg-success/);
  } finally { await ui.close(); }
});

test('runs#14 C3 and runs#16 E4: a failed run has one Run again (the header) and its choices sit in one row', async () => {
  const ui = await open('failed');
  try {
    await ui.page.locator('[data-testid="monitor-failure-choices"]').waitFor({ timeout: 15000 });
    assert.equal(await ui.page.getByRole('button', { name: 'Run again' }).count(), 1, 'one Run again');
    assert.equal(await hero(ui.page).getByRole('button', { name: 'Run again' }).count(), 1, 'it is the header button');
    // runs#21 moved "Open the run in Databricks" to the header, so a readable failed run lists one choice (Copy).
    assert.equal(await ui.page.locator('[data-testid="monitor-failure-choices"] li').count(), 1, 'Copy is the only choice here');
  } finally { await ui.close(); }
  // the row check needs two choices: a run Inspire cannot read adds Check again.
  const mount = (app) => {
    app.get('/api/inspire/session', (_req, res) => res.status(404).json({ error: 'not found' }));
    app.get('/api/inspire/steps', (_req, res) => res.json({ steps: [] }));
    app.get('/api/run/777', (_req, res) => res.status(403).json({ error: 'no access' }));
  };
  const ui2 = await openUi('monitor', {}, '', { mount });
  try {
    await ui2.page.locator('[data-testid="monitor-failure-choices"]').waitFor({ timeout: 15000 });
    const tops = await ui2.page.locator('[data-testid="monitor-failure-choices"] li').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    assert.ok(tops.length >= 2 && new Set(tops).size === 1, `choices share one row: ${tops}`);
  } finally { await ui2.close(); }
});

// REQ-608 S7 chunk 4: runs#32 (Cancel is destructive), value#14 (tiles say how many are still being checked), docs#6 (step heading is the question).
const C4_RUNS = [
  { plan_id: 'r-ok', session_id: '1', domain: 'Gamma', status: 'deferred' },
];
const mountRuns = (app) => app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: C4_RUNS, cache: {} }));

test('runs#32: Cancel is styled as the destructive action, not like Open', async () => {
  const ui = await openUi('runs', {}, '', { mount: mountRuns });
  try {
    const row = ui.page.locator('[data-run-row="r-ok"]');
    await ui.page.locator('[data-runs-tab="deferred"]').click(); // REQ-648: the deferred runs sit on their own tab
    await row.waitFor({ timeout: 15000 });
    const look = (name) => row.getByRole('button', { name, exact: true }).evaluate((b) => { const s = getComputedStyle(b); return { color: s.color, border: s.borderTopColor }; });
    const open = await look('Open');
    const cancel = await look('Cancel');
    assert.notEqual(cancel.color, open.color, JSON.stringify({ open, cancel }));
    assert.notEqual(cancel.border, open.border, JSON.stringify({ open, cancel }));
  } finally { await ui.close(); }
});

test('value#14: while the live status is not read yet, the tiles say how many are being checked', async () => {
  const mount = (app) => app.get('/api/inspire/implement/live', () => {}); // never answers: the tiles stay in "Checking"
  const ui = await openUi('implement', STUDIO_STATE, '', { mount });
  try {
    const tiles = ui.page.locator('[data-asset-tiles]');
    await tiles.waitFor({ timeout: 15000 });
    await ui.page.waitForFunction(() => /^Checking \d+ of 6$/.test(document.querySelector('[data-asset-tiles] [data-tile-state]')?.textContent || ''), null, { timeout: 15000 })
      .catch(() => {});
    const states = await tiles.locator('[data-tile-state]').allInnerTexts();
    const checking = states.filter((s) => s.startsWith('Checking'));
    assert.ok(checking.length > 0, JSON.stringify(states));
    for (const s of checking) assert.equal(s, `Checking ${checking.length} of 6`, JSON.stringify(states));
  } finally { await ui.close(); }
});

test('REQ-482: every tile that is still checking its live status shows a spinner, not static text', async () => {
  const mount = (app) => app.get('/api/inspire/implement/live', () => {});
  const ui = await openUi('implement', STUDIO_STATE, '', { mount });
  try {
    const tiles = ui.page.locator('[data-asset-tiles]');
    await tiles.waitFor({ timeout: 15000 });
    await ui.page.waitForFunction(() => /^Checking/.test(document.querySelector('[data-asset-tiles] [data-tile-state]')?.textContent || ''), null, { timeout: 15000 });
    const rows = await tiles.locator('[data-tile-state]').evaluateAll((els) => els.filter((e) => e.textContent.startsWith('Checking')).map((e) => !!e.querySelector('[data-tile-spinner]')));
    assert.ok(rows.length > 0, 'at least one tile is checking');
    assert.ok(rows.every(Boolean), JSON.stringify(rows));
  } finally { await ui.close(); }
});

test('docs#6: the first step heading is the question alone, and the question is not repeated under it', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount: (app) => {
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
    app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ run: { totals: [], n: 0, n_calculated: 0, n_estimated: 0, n_none: 0, by_verb: [] }, use_cases: {} }));
  } });
  const { page } = ui;
  try {
    await page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor({ timeout: 15000 });
    await page.getByRole('checkbox', { name: 'Select Predict churn', exact: true }).check();
    await page.getByRole('checkbox', { name: 'Select Score upsell', exact: true }).check();
    await page.locator('[data-value-bulk-bar]').getByRole('button', { name: /Strategy Docs/ }).click();
    const dialog = page.getByRole('dialog', { name: /Strategy Docs/ });
    await dialog.waitFor();
    const section = dialog.locator('[data-docs-page="documents"]');
    assert.equal((await section.locator('h3').innerText()).trim(), 'Which documents do you want?');
    assert.equal(await section.getByText('Which documents do you want?').count(), 1, 'the question shows once');
  } finally { await ui.close(); }
});
