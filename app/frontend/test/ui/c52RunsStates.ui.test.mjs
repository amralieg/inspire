// c52 RUN-1 / RUN-2 (A2): the Runs page groups and labels Running / Enqueued / Completed (+ Failed, Cancelled, Deferred), hides Archived until
// "Show archived", archives / restores / deletes through the runplans endpoints (delete confirms and lists the assets it does NOT remove),
// shows a 409 refusal's text, and exposes onOpenRun on a row click. API mocked (contract of lane c47_runs_a1).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const LABEL = { running: 'Running', queued: 'Enqueued', done: 'Completed', archived: 'Archived', failed: 'Failed', cancelled: 'Cancelled', deferred: 'Deferred' };
const ROWS = [
  ['p-1', 'running'], ['p-2', 'queued'], ['p-3', 'done'], ['p-4', 'failed'], ['p-5', 'cancelled'], ['p-6', 'deferred'], ['p-7', 'archived'],
].map(([plan_id, status]) => ({ plan_id, session_id: '5001', domain: `Dom-${plan_id}`, status, label: LABEL[status] }));

function mountRuns(state) {
  return (app) => {
    // D-C52-27: the RUN-3 pane opens on row click and reads these
    app.get('/api/inspire/results', (_req, res) => res.json({ found: true, results: { executive_summary: 'Use cases found.', domains: [] } }));
    app.get('/api/inspire/runplans/saved_cost', (_req, res) => res.json({ saved: null, manual_estimate: 1200, actual_cost: null, formula: 'tables x hours x rate - actual cost', inputs: { tables: 6, llm_cost: null, dbu_cost: null } }));
    app.get('/api/inspire/runplans/assets', (req, res) => { state.assetsFor.push(req.query.planId); res.json({ apps: ['Sales App'], dashboards: ['Revenue Board'], genie: ['Orders Genie'] }); });
    app.get('/api/inspire/runplans', (req, res) => {
      state.includes.push(req.query.include || '');
      res.json({ runs: state.runs.filter((r) => r.status !== 'archived' || req.query.include === 'archived') });
    });
    for (const verb of ['archive', 'restore', 'delete']) {
      app.post(`/api/inspire/runplans/${verb}`, (req, res) => {
        const id = req.body?.planId || req.body?.plan_id;
        state.calls.push(`${verb}:${id}`);
        state.sessions.push(String(req.body?.session_id ?? req.body?.sessionId ?? ''));
        if (state.refuse) return res.status(409).json({ error: state.refuse });
        const sid = req.body?.session_id ?? req.body?.sessionId;
        const r = state.runs.find((x) => x.plan_id === id && (sid == null || String(x.session_id) === String(sid)));
        if (verb === 'archive') Object.assign(r, { status: 'archived', label: 'Archived' });
        if (verb === 'restore') Object.assign(r, { status: 'done', label: 'Completed' });
        if (verb === 'delete') state.runs = state.runs.filter((x) => x.plan_id !== id);
        return res.json({ planId: id, ok: true });
      });
    }
  };
}
const fresh = () => ({ runs: ROWS.map((r) => ({ ...r })), calls: [], sessions: [], includes: [], assetsFor: [], refuse: '' });
const row = (page, id) => page.locator(`[data-run-row="${id}"]`);

test('RUN-1: a run in each state is grouped and labelled; Archived is hidden until Show archived', async () => {
  const state = fresh();
  const ui = await openUi('runs', {}, '', { mount: mountRuns(state) });
  const { page } = ui;
  try {
    await row(page, 'p-1').waitFor({ timeout: 15000 });
    assert.equal(await page.locator('[data-run-section="running"] [data-run-row="p-1"]').count(), 1);
    assert.equal(await page.locator('[data-run-section="queued"] [data-run-row="p-2"]').count(), 1);
    assert.ok(await page.getByRole('heading', { name: /^Enqueued/ }).count(), 'the queued section is titled Enqueued');
    for (const [id, text] of [['p-1', 'Running'], ['p-2', 'Enqueued'], ['p-3', 'Completed'], ['p-4', 'Failed'], ['p-5', 'Cancelled']]) {
      assert.match(await row(page, id).innerText(), new RegExp(text), `${id} says ${text}`);
    }
    assert.equal(await page.locator('[data-run-section="finished"] [data-run-row]').count(), 3, 'completed, failed, cancelled are visible');
    assert.equal(await row(page, 'p-7').count(), 0, 'archived hidden by default');
    assert.ok(!state.includes.includes('archived'), 'the default read does not ask for archived');
    await page.getByLabel('Show archived').check();
    await row(page, 'p-7').waitFor({ timeout: 8000 });
    assert.ok(state.includes.includes('archived'), 'the filter fetches include=archived');
    assert.match(await row(page, 'p-7').innerText(), /Archived/);
    assert.equal(await page.locator('[data-run-section="archived"] [data-run-row="p-7"]').count(), 1);
    await page.locator('[data-runs-tab="deferred"]').click();
    await row(page, 'p-6').waitFor({ timeout: 5000 });
    assert.match(await row(page, 'p-6').innerText(), /Deferred/);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('RUN-2: archive (finished only), restore and delete call their endpoints and refresh; running and queued rows have no archive or delete', async () => {
  const state = fresh();
  const ui = await openUi('runs', {}, '', { mount: mountRuns(state) });
  const { page } = ui;
  try {
    await row(page, 'p-1').waitFor({ timeout: 15000 });
    for (const id of ['p-1', 'p-2']) {
      assert.equal(await row(page, id).getByRole('button', { name: 'Archive' }).count(), 0, `${id} cannot be archived`);
      assert.equal(await row(page, id).getByRole('button', { name: 'Delete' }).count(), 0, `${id} cannot be deleted`);
    }
    await row(page, 'p-3').getByRole('button', { name: 'Archive' }).click();
    await until(async () => (await row(page, 'p-3').count()) === 0);
    assert.ok(state.calls.includes('archive:p-3'));
    await page.getByLabel('Show archived').check();
    await row(page, 'p-3').waitFor({ timeout: 8000 });
    await row(page, 'p-3').getByRole('button', { name: 'Restore' }).click();
    await until(async () => /Completed/.test(await row(page, 'p-3').innerText().catch(() => '')) && (await row(page, 'p-3').getByRole('button', { name: 'Restore' }).count()) === 0);
    assert.ok(state.calls.includes('restore:p-3'));
    await row(page, 'p-4').getByRole('button', { name: 'Delete' }).click();
    assert.equal(state.calls.includes('delete:p-4'), false, 'delete waits for the confirm');
    await until(async () => (await page.getByRole('dialog').count()) === 1);
    await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
    await until(async () => (await row(page, 'p-4').count()) === 0);
    assert.ok(state.calls.includes('delete:p-4'));
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('RUN-2: the delete dialog lists the run\'s assets and says they are NOT removed', async () => {
  const state = fresh();
  const ui = await openUi('runs', {}, '', { mount: mountRuns(state) });
  const { page } = ui;
  try {
    await row(page, 'p-4').waitFor({ timeout: 15000 });
    await row(page, 'p-4').getByRole('button', { name: 'Delete' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByText('Sales App').waitFor({ timeout: 8000 });
    const text = await dialog.innerText();
    for (const name of ['Sales App', 'Revenue Board', 'Orders Genie']) assert.match(text, new RegExp(name));
    assert.match(text, /not removed|NOT removed|not be removed/i);
    assert.deepEqual(state.assetsFor, ['p-4']);
    await dialog.getByRole('button', { name: /Cancel|Keep/ }).click();
    await until(async () => (await page.getByRole('dialog').count()) === 0);
    assert.equal(state.calls.length, 0, 'cancelling the dialog deletes nothing');
  } finally { await ui.close(); }
});

test('RUN-2: a 409 refusal shows its message; a row click calls onOpenRun', async () => {
  const state = fresh();
  state.refuse = 'This run is still running. Cancel it first.';
  const ui = await openUi('runs', {}, '', { mount: mountRuns(state) });
  const { page } = ui;
  try {
    await row(page, 'p-3').waitFor({ timeout: 15000 });
    await row(page, 'p-3').getByRole('button', { name: 'Archive' }).click();
    await page.getByRole('alert').getByText(state.refuse).waitFor({ timeout: 8000 });
    await row(page, 'p-3').locator('b, span').first().click();
    await until(async () => (await page.getByLabel('Opened').innerText()) === 'pane:p-3');
    assert.deepEqual(ui.pageErrors.filter((e) => !/409/.test(String(e))), []); // the browser logs the refused request itself
  } finally { await ui.close(); }
});

test('RUN-2: a plan id shared by two sessions: the pane Archive sends the opened row\'s session and that row leaves the default view', async () => {
  const state = fresh();
  state.runs = [{ plan_id: 'dup', session_id: '5001', domain: 'Dom-A', status: 'done', label: 'Completed' }, { plan_id: 'dup', session_id: '5002', domain: 'Dom-B', status: 'done', label: 'Completed' }];
  const ui = await openUi('runs', {}, '', { mount: mountRuns(state) });
  const { page } = ui;
  try {
    await row(page, 'dup').first().waitFor({ timeout: 15000 });
    await page.getByText('Dom-B').first().click();
    await page.locator('[data-run-pane]').getByRole('button', { name: 'Archive' }).click();
    await until(async () => state.calls.includes('archive:dup'));
    assert.deepEqual(state.sessions, ['5002'], 'the pane archives the session of the row that was opened');
    await until(async () => (await page.getByText('Dom-B').count()) === 0);
    assert.equal(await row(page, 'dup').count(), 1, 'the other session\'s run stays');
    assert.ok(await page.getByText('Dom-A').count() > 0, 'the remaining row is the other session\'s');
  } finally { await ui.close(); }
});
