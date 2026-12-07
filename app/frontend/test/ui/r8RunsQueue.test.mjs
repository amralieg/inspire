// r8_runs_queue: Up next strip, run detail panel, Do not run, Run.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const run = (id, order, status, extra = {}) => ({ plan_id: id, session_id: '7001', domain: `Dom${id}`, status, order, reason: `reason of ${id}`, subdomains: ['Sub One'], core_tables: [`m.s.${id}a`], context_tables: [`m.c.${id}x`], ...extra });

async function open(runs) {
  const state = { runs, started: [], deferred: [] };
  const move = (key, to) => (req, res) => {
    state[key].push(req.body?.plan_id);
    const row = state.runs.find((r) => r.plan_id === req.body?.plan_id);
    if (row) row.status = to;
    res.json({ plan_id: req.body?.plan_id, status: to });
  };
  const ui = await openUi('runs', {}, '', { mount: (app) => {
    app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: state.runs }));
    app.post('/api/inspire/runplans/start', move('started', 'queued'));
    app.post('/api/inspire/runplans/defer', move('deferred', 'deferred'));
  } });
  return { state, ui };
}
const inSection = (page, section, id) => page.locator(`[data-run-section="${section}"] [data-run-row="${id}"]`);

test('R8-Q7 Up next shows the first 3 queued runs in plan order', async () => {
  const { ui } = await open([run('d', 4, 'queued'), run('a', 1, 'queued'), run('c', 3, 'queued'), run('b', 2, 'queued'), run('z', 0, 'deferred')]);
  try {
    await ui.page.locator('[data-up-next-run]').first().waitFor({ timeout: 15000 });
    assert.deepEqual(await ui.page.locator('[data-up-next-run]').evaluateAll((els) => els.map((e) => e.getAttribute('data-up-next-run'))), ['a', 'b', 'c']);
    assert.equal(await ui.page.locator('[data-next-best-run]').getAttribute('data-next-best-run'), 'a', 'REQ-648: the Next best run line names the first queued run');
  } finally { await ui.close(); }
});

test('R8-Q8 Do not run on a queued run posts defer and the run moves to Deferred', async () => {
  const { state, ui } = await open([run('a', 1, 'queued', { core_tables: ['m.s.t1', 'm.s.t2'], context_tables: ['m.c.k1', 'm.c.k2'] }), run('b', 2, 'queued')]);
  const { page } = ui;
  try {
    await page.locator('[data-run-row="a"]').waitFor({ timeout: 15000 });
    await page.locator('[data-run-row="a"]').click();
    const panel = page.locator('[data-run-detail="a"]');
    await panel.waitFor({ timeout: 5000 });
    const text = await panel.innerText();
    for (const s of ['Doma', 'Sub One', 'm.s.t1', 'm.s.t2', 'm.c.k1', 'm.c.k2', 'reason of a']) assert.ok(text.includes(s), `panel shows ${s}`);
    await panel.getByRole('button', { name: 'Do not run' }).click();
    await until(async () => state.deferred.length === 1);
    assert.deepEqual(state.deferred, ['a']);
    await page.locator('[data-runs-tab="deferred"]').click();
    await inSection(page, 'deferred', 'a').waitFor({ timeout: 10000 });
    assert.equal(await page.locator('[data-up-next-run="a"]').count(), 0);
  } finally { await ui.close(); }
});

test('R8-Q9 Run on a deferred run posts start and the run returns to Queued', async () => {
  const { state, ui } = await open([run('a', 1, 'queued'), run('z', 0, 'deferred')]);
  const { page } = ui;
  try {
    await page.locator('[data-runs-tab="deferred"]').click();
    await page.locator('[data-run-section="deferred"] [data-run-row="z"]').click();
    const panel = page.locator('[data-run-detail="z"]');
    await panel.waitFor({ timeout: 15000 });
    assert.equal(await panel.getByRole('button').count(), 1);
    await panel.getByRole('button', { name: 'Run', exact: true }).click();
    await until(async () => state.started.length === 1);
    assert.deepEqual(state.started, ['z']);
    await page.locator('[data-runs-tab="active"]').click();
    await inSection(page, 'queued', 'z').waitFor({ timeout: 10000 });
  } finally { await ui.close(); }
});

test('R8-Q10 the detail panel keeps one size for queued and deferred runs', async () => {
  const eight = Array.from({ length: 8 }, (_, i) => `m.s.big${i}`);
  const { ui } = await open([run('a', 1, 'queued'), run('z', 0, 'deferred', { core_tables: eight })]);
  const { page } = ui;
  try {
    await page.locator('[data-run-row="a"]').click();
    const box1 = await page.locator('[data-run-detail="a"]').boundingBox();
    await page.locator('[data-runs-tab="deferred"]').click();
    await page.locator('[data-run-row="z"]').click();
    const box2 = await page.locator('[data-run-detail="z"]').boundingBox();
    assert.ok(Math.abs(box1.width - box2.width) <= 1 && Math.abs(box1.height - box2.height) <= 1, JSON.stringify([box1, box2]));
  } finally { await ui.close(); }
});
