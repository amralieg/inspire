// REQ-648 (chunk_03_3): the Runs page opens with one "next best run" card: the highest-ranked not-started run, its reason, table count and Start.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

test('REQ-648 Runs page shows the highest-ranked deferred run as the next best run with its reason and a Start button', async () => {
  const state = {
    started: [],
    runs: [
      { plan_id: 'p-b', session_id: '7001', domain: 'People', status: 'deferred', order: 2, reason: 'headcount planning use cases', core_tables: ['m.s.a'] },
      { plan_id: 'p-a', session_id: '7001', domain: 'Supply', status: 'deferred', order: 1, reason: 'stock-out and lead-time use cases', core_tables: ['m.s.a', 'm.s.b', 'm.s.c'] },
    ],
  };
  const ui = await openUi('runs', {}, '', { mount: (app) => {
    app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: state.runs }));
    app.post('/api/inspire/runplans/start', (req, res) => {
      state.started.push(req.body?.plan_id);
      const row = state.runs.find((r) => r.plan_id === req.body?.plan_id);
      if (row) row.status = 'running';
      res.json({ plan_id: req.body?.plan_id, status: 'running' });
    });
  } });
  const { page } = ui;
  try {
    const card = page.locator('[data-next-best-run]');
    await card.waitFor({ timeout: 15000 });
    const text = await card.innerText();
    assert.match(text, /Next best run: Supply/);
    assert.match(text, /stock-out and lead-time use cases/);
    assert.match(text, /3 tables/);
    await card.getByRole('button', { name: 'Start' }).click();
    await until(async () => state.started.length === 1);
    assert.deepEqual(state.started, ['p-a']);
    await until(async () => /Next best run: People/.test(await page.locator('[data-next-best-run]').innerText()));
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
