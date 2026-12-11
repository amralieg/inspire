// REQ-804: on the Runs page a queued run can be removed from the queue, moved up or moved later, and the running run keeps running
// (it has none of those buttons). API mocked; the backend order and the 409 on a running run are pinned by backend/test/c43QueueMove.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const ROWS = [['q-run', 'running', 'Running'], ['q-a', 'queued', 'Enqueued'], ['q-b', 'queued', 'Enqueued']]
  .map(([plan_id, status, label]) => ({ plan_id, session_id: '5001', domain: `Dom-${plan_id}`, status, label }));

test('REQ-804: a queued run has Move up, Move later and Remove from queue that call their endpoints; the running run has none', async () => {
  const state = { runs: ROWS.map((r) => ({ ...r })), calls: [] };
  const mount = (app) => {
    app.get('/api/inspire/results', (_req, res) => res.json({ found: true, results: { executive_summary: '', domains: [] } }));
    app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: state.runs }));
    app.post('/api/inspire/runplans/move', (req, res) => { state.calls.push(`move:${req.body?.plan_id}:${req.body?.direction}`); res.json({ ok: true }); });
    app.post('/api/inspire/runplans/defer', (req, res) => {
      state.calls.push(`defer:${req.body?.plan_id}`);
      state.runs = state.runs.map((r) => (r.plan_id === req.body?.plan_id ? { ...r, status: 'deferred', label: 'Deferred' } : r));
      res.json({ ok: true });
    });
  };
  const ui = await openUi('runs', {}, '', { mount });
  const { page } = ui;
  const row = (id) => page.locator(`[data-run-row="${id}"]`);
  try {
    await row('q-a').waitFor({ timeout: 15000 });
    for (const name of ['Move up', 'Move later', 'Remove from queue']) {
      assert.equal(await row('q-run').getByRole('button', { name }).count(), 0, `the running run has no ${name}`);
      assert.equal(await row('q-a').getByRole('button', { name }).count(), 1, `a queued run has ${name}`);
    }
    await row('q-b').getByRole('button', { name: 'Move up' }).click();
    await until(async () => state.calls.includes('move:q-b:up'));
    await row('q-a').getByRole('button', { name: 'Move later' }).click();
    await until(async () => state.calls.includes('move:q-a:later'));
    await row('q-a').getByRole('button', { name: 'Remove from queue' }).click();
    await until(async () => state.calls.includes('defer:q-a'));
    assert.deepEqual(state.calls.filter((c) => c.includes('q-run')), [], 'the running run is never touched');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
