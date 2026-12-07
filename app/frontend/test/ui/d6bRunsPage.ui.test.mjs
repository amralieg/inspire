// d6b acceptance (REQ-587 T-587-UI-09 UI half, T-587-UI-10): the Runs page shows Running, Queued and Deferred rows with progress, Open and
// Start; Start on a deferred row while 2 run shows Queued; failed and cancelled show their state; a deferred run lists missing tables.
// A card carrying merged_into renders "merged into X" with a working link; cross-domain cards are marked. The d6b builder may not edit this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const RUNS = [
  { plan_id: 'p-1', session_id: '5001', domain: 'Alpha', status: 'running', job_run_id: '801', progress: { done: 3, total: 10 } },
  { plan_id: 'p-2', session_id: '5001', domain: 'Beta', status: 'running', job_run_id: '802', progress: { done: 7, total: 10 } },
  { plan_id: 'p-3', session_id: '5001', domain: 'Gamma', status: 'queued', progress: { done: 0, total: 0 } },
  { plan_id: 'p-4', session_id: '5001', domain: 'Delta', status: 'deferred', progress: { done: 0, total: 0 } },
  { plan_id: 'p-5', session_id: '5001', domain: 'Epsilon', status: 'deferred', missing_tables: ['main.gone.orders', 'main.gone.items'] },
  { plan_id: 'p-6', session_id: '5001', domain: 'Zeta', status: 'failed' },
  { plan_id: 'p-7', session_id: '5001', domain: 'Eta', status: 'cancelled' },
];

function mountRuns(state) {
  return (app) => {
    app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: state.runs }));
    app.post('/api/inspire/runplans/start', (req, res) => {
      state.started.push(req.body?.plan_id);
      const running = state.runs.filter((r) => r.status === 'running').length;
      const row = state.runs.find((r) => r.plan_id === req.body?.plan_id);
      if (row) row.status = running >= 2 ? 'queued' : 'running';
      res.json({ plan_id: req.body?.plan_id, status: row?.status });
    });
    app.post('/api/inspire/runplans/cancel', (req, res) => {
      const row = state.runs.find((r) => r.plan_id === req.body?.plan_id);
      if (row) row.status = 'cancelled';
      res.json({ plan_id: req.body?.plan_id, status: 'cancelled' });
    });
  };
}
const fresh = () => ({ runs: RUNS.map((r) => ({ ...r })), started: [] });
const row = (page, id) => page.locator(`[data-run-row="${id}"]`);

test('T-587-UI-09: Running, Queued and Deferred sections list their runs with progress and Open (must-fail on the base)', async () => {
  const state = fresh();
  const ui = await openUi('runs', {}, '', { mount: mountRuns(state) });
  const { page } = ui;
  try {
    await row(page, 'p-1').waitFor({ timeout: 15000 });
    for (const name of ['Running', 'Queued']) assert.ok(await page.getByRole('heading', { name: new RegExp(`^${name}`) }).count(), `${name} section`);
    assert.equal(await page.getByRole('heading', { name: /^Not running/ }).count(), 0, 'REQ-648: the deferred runs are hidden on the default Active tab');
    assert.equal(await page.locator('[data-run-section="running"] [data-run-row]').count(), 2, 'two running');
    assert.equal(await page.locator('[data-run-section="queued"] [data-run-row]').count(), 1);
    assert.equal(await page.locator('[data-run-section="deferred"] [data-run-row]').count(), 0);
    assert.ok(await row(page, 'p-1').getByRole('button', { name: 'Open' }).count(), 'p-1 has Open');
    assert.ok(await row(page, 'p-3').getByRole('button', { name: 'Open' }).count(), 'p-3 has Open');
    await page.locator('[data-runs-tab="deferred"]').click();
    await row(page, 'p-4').waitFor({ timeout: 5000 });
    assert.ok(await page.getByRole('heading', { name: /^Not running/ }).count(), 'Not running section on the Deferred tab');
    assert.equal(await page.locator('[data-run-section="deferred"] [data-run-row]').count(), 2);
    assert.ok(await row(page, 'p-4').getByRole('button', { name: 'Open' }).count(), 'p-4 has Open');
    await page.locator('[data-runs-tab="active"]').click();
    await row(page, 'p-1').waitFor({ timeout: 5000 });
    assert.match(await row(page, 'p-1').innerText(), /3 of 10/, 'progress text');
    assert.ok(await row(page, 'p-1').getByRole('progressbar').count(), 'progress bar');
    await page.locator('[data-runs-tab="deferred"]').click();
    await row(page, 'p-4').waitFor({ timeout: 5000 });
    assert.ok(await row(page, 'p-4').getByRole('button', { name: 'Start' }).count(), 'a deferred row has Start');
    await page.locator('[data-runs-tab="active"]').click();
    await row(page, 'p-1').waitFor({ timeout: 5000 });
    assert.equal(await row(page, 'p-1').getByRole('button', { name: 'Start' }).count(), 0, 'a running row has no Start');
    await row(page, 'p-1').getByRole('button', { name: 'Open' }).click();
    await until(async () => (await page.getByLabel('Opened').innerText()) === 'p-1');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('T-587-UI-09: Start on a deferred run while 2 are running shows Queued (must-fail on the base)', async () => {
  const state = fresh();
  const ui = await openUi('runs', {}, '', { mount: mountRuns(state) });
  const { page } = ui;
  try {
    await row(page, 'p-1').waitFor({ timeout: 15000 });
    await page.locator('[data-runs-tab="deferred"]').click();
    await row(page, 'p-4').waitFor({ timeout: 5000 });
    await row(page, 'p-4').getByRole('button', { name: 'Start' }).click();
    await until(() => state.started.includes('p-4'));
    await page.locator('[data-runs-tab="active"]').click();
    await page.locator('[data-run-section="queued"] [data-run-row="p-4"]').waitFor({ timeout: 10000 });
    assert.match(await row(page, 'p-4').innerText(), /Queued/);
    assert.equal(await page.locator('[data-run-section="running"] [data-run-row]').count(), 2, 'still two running');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('T-587-UI-09: failed and cancelled runs show their state; a deferred run lists its missing tables (must-fail on the base)', async () => {
  const state = fresh();
  const ui = await openUi('runs', {}, '', { mount: mountRuns(state) });
  const { page } = ui;
  try {
    await row(page, 'p-6').waitFor({ timeout: 15000 });
    assert.match(await row(page, 'p-6').innerText(), /Failed/);
    assert.match(await row(page, 'p-7').innerText(), /Cancelled/);
    assert.equal(await page.locator('[data-run-section="running"] [data-run-row="p-6"]').count(), 0, 'a failed run is not listed as running');
    await page.locator('[data-runs-tab="deferred"]').click();
    const gone = await row(page, 'p-5').innerText();
    assert.match(gone, /main\.gone\.orders/);
    assert.match(gone, /main\.gone\.items/);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('T-587-UI-10: a merged card says "merged into X" with a working link; a cross-domain card is marked (must-fail on the base)', async () => {
  const ui = await openUi('runs', {}, '&step=cards');
  const { page } = ui;
  try {
    await page.locator('[data-card="uc-2"]').waitFor({ timeout: 15000 });
    const merged = page.locator('[data-card="uc-2"]');
    assert.match(await merged.innerText(), /merged into One/i, 'names the card it merged into');
    await merged.getByRole('link', { name: /One/ }).click();
    await until(async () => (await page.getByLabel('Opened').innerText()) === 'uc-1');
    assert.match(await page.locator('[data-card="uc-3"]').innerText(), /cross-domain/i);
    assert.doesNotMatch(await page.locator('[data-card="uc-1"]').innerText(), /merged into|cross-domain/i, 'a plain card carries no note');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
