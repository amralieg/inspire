// REQ-608 lane 7: Monitor and Runs page findings (runs#12-#26, #32). One assertion per finding id, the TO state, plus the probe from ./support/uiFlowProbe.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { itemsOf } from './req510Declutter.mjs';

test.after(closeBrowser);
const PROBE = fs.readFileSync(new URL('./support/uiFlowProbe.js', import.meta.url), 'utf8');
const probe = async (page) => JSON.parse(await page.evaluate(PROBE));

const MINUTE = 60 * 1000;
const ago = (ms) => new Date(Date.now() - ms).toISOString();
let n = 0;
const step = (stage, status, extra = {}) => ({ step_id: String(++n), session_id: '42', stage_name: stage, step_name: `${stage} step`, sub_step_name: '',
  status, message: `${stage} message`, progress_increment: 5, last_updated: ago((60 - n) * MINUTE), result_json: {}, ...extra });
const END = { start_time: Date.now() - 60 * MINUTE, end_time: Date.now() - MINUTE, tasks: [] };
const LIVE = { life_cycle_state: 'RUNNING', start_time: Date.now() - 30 * MINUTE, tasks: [] };
const STOPPED = { life_cycle_state: 'TERMINATED', result_state: 'CANCELED', ...END };
const FAILED = { life_cycle_state: 'TERMINATED', result_state: 'FAILED', state_message: 'Workload failed', ...END };
const DONE = { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS', ...END };
const UCS = ['A', 'B', 'C'].map((x, i) => ({ id: `N01-U0${i}`, name: `Predict ${x}`, business_domain: 'Customer', priority: 'High' }));
const base = () => [step('Setup', 'ended_success'), step('Business Understanding', 'ended_success'), step('Data Preparation', 'ended_success')];
const gen = (status, ucs) => step('Use Case Generation', status, { result_json: { use_cases: ucs } });

function backend(steps, run) {
  return (app) => {
    app.get('/api/inspire/session', (_req, res) => res.json({ session: { session_id: '42', business_name: 'Acme', completed_percent: run === LIVE ? 50 : 100,
      completed_on: run === LIVE ? null : ago(MINUTE), last_updated: ago(MINUTE), processing_status: run === LIVE ? 'processing' : 'done' } }));
    app.get('/api/inspire/steps', (req, res) => res.json({ steps: req.query.since ? [] : steps }));
    app.post('/api/inspire/ack', (_req, res) => res.json({ success: true }));
    app.get('/api/run/777/cancel', (_req, res) => res.json({ allowed: true }));
    app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: 'Inspire Discover', run_page_url: 'https://workspace.example.com/#job/1/run/777', ...run }));
  };
}
async function open(steps, run, wait = 'running') {
  const ui = await openUi('monitor', {}, '', { mount: backend(steps, run) });
  await ui.page.setViewportSize({ width: 1440, height: 900 });
  await ui.page.locator(wait ? `[data-monitor-hero][data-state="${wait}"]` : '[data-monitor-hero]').first().waitFor({ timeout: 25000 });
  return ui;
}
const visible = (page, name) => page.getByRole('button', { name }).evaluateAll((l) => l.filter((b) => b.offsetParent).length);

test('monitor running: runs#12 runs#14 one visible destructive Stop in the header, no card copy, none in More', async () => {
  const ui = await open([...base(), gen('started', UCS)], LIVE);
  try {
    const { page } = ui;
    assert.equal(await visible(page, 'Stop this run'), 1);
    assert.equal(await page.locator('[data-monitor-hero] [data-variant=danger]').count(), 1);
    assert.ok(!(await page.getByRole('menuitem').allInnerTexts()).includes('Stop this run')); // superseded by REQ-1546, D-C128-4: no menu holds Stop
    const p = await probe(page);
    assert.deepEqual(p.smallTargets, []);
  } finally { await ui.close(); }
});

test('monitor running with nothing landed: runs#20 placeholders say "Example, not a result"', async () => {
  const ui = await open(base(), LIVE);
  try {
    assert.ok(await ui.page.getByText('Example, not a result').count() >= 1);
    assert.equal(await ui.page.getByText('Predict customer churn').count() > 0 && await ui.page.locator('[data-live-use-case]').count(), 0);
  } finally { await ui.close(); }
});

test('monitor running: runs#16 the side cards share one width', async () => {
  const ui = await open([...base(), gen('started', UCS)], LIVE);
  try {
    const w = await ui.page.locator('aside > *').evaluateAll((l) => l.filter((e) => e.offsetParent).map((e) => Math.round(e.getBoundingClientRect().width)));
    assert.ok(w.length >= 2);
    assert.equal(new Set(w).size, 1, w.join(','));
  } finally { await ui.close(); }
});

test('monitor stopped: runs#13 one filled "Start a new run" in the hero; runs#18 the status card is neutral', async () => {
  const ui = await open([...base(), gen('ended_success', UCS)], STOPPED, '');
  try {
    const { page } = ui;
    assert.equal(await page.locator('[data-monitor-hero] [data-variant=primary]').filter({ hasText: 'Start a new run' }).count(), 1);
    const cls = await page.locator('[data-testid=monitor-status]').getAttribute('class');
    assert.ok(!/error|db-red|danger/.test(cls), cls);
  } finally { await ui.close(); }
});

test('monitor failed: runs#15 the hero primary is not repeated in More', async () => {
  const ui = await open([...base(), gen('failed', [])], FAILED, 'failed');
  try {
    const { page } = ui;
    const prim = await page.locator('[data-monitor-hero] [data-variant=primary]').allInnerTexts();
    const items = (await itemsOf(page, page.locator('[data-monitor-hero]').first())) || [];
    for (const t of prim) assert.ok(!items.includes(t.trim()), `${t} also in More: ${items}`);
  } finally { await ui.close(); }
});

test('monitor finished with no use cases: runs#22 says so, not an empty panel', async () => {
  const ui = await open(base(), DONE, 'done');
  try { assert.ok(await ui.page.getByText('No use cases were written.').count() >= 1); } finally { await ui.close(); }
});

const RUNS = [
  { plan_id: 'p-1', session_id: '5001', domain: 'Alpha', status: 'running', job_run_id: '801', progress: { done: 3, total: 10 } },
  { plan_id: 'p-4', session_id: '5001', domain: 'Delta', status: 'deferred' },
  { plan_id: 'p-5', session_id: '5001', domain: 'Epsilon', status: 'deferred', missing_tables: ['main.gone.orders'] },
  { plan_id: 'p-6', session_id: '5001', domain: 'Zeta', status: 'failed', reason: 'Warehouse stopped' },
];
test('runs page: runs#23 #24 #25 #26 #32 one column grid, Open then Cancel then Start, Start blocked by missing tables, Run again, destructive Cancel', async () => {
  const ui = await openUi('runs', {}, '', { mount: (app) => app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: RUNS })) });
  try {
    const { page } = ui;
    await page.locator('[data-run-row="p-1"]').waitFor({ timeout: 15000 });
    const x = (id, name) => page.locator(`[data-run-row="${id}"]`).getByRole('button', { name, exact: true }).evaluate((b) => Math.round(b.getBoundingClientRect().left));
    const o1 = await x('p-1', 'Open'); const o6 = await x('p-6', 'Open');
    const cancel = await x('p-1', 'Cancel'); const again = await x('p-6', 'Run again');
    const col = (id, name) => page.locator(`[data-run-row="${id}"]`).getByRole('button', { name, exact: true }).evaluate((b) => getComputedStyle(b).color);
    assert.notEqual(await col('p-1', 'Cancel'), await col('p-1', 'Open')); // #32
    await page.locator('[data-runs-tab="deferred"]').click(); // REQ-648: the deferred runs sit on their own tab
    await page.locator('[data-run-row="p-4"]').waitFor({ timeout: 15000 });
    const open_ = [o1, await x('p-4', 'Open'), o6];
    assert.equal(new Set(open_).size, 1, `Open column ${open_}`); // #23
    const start = await x('p-4', 'Start');
    assert.ok(open_[0] < cancel && cancel < start, `${open_[0]} ${cancel} ${start}`); // #24
    assert.equal(again, start); // #23/#26 one column for the filled action
    assert.equal(await page.locator('[data-run-row="p-5"]').getByRole('button', { name: 'Start' }).isDisabled(), true); // #25
    assert.match(await page.locator('[data-run-row="p-5"] [data-run-missing]').innerText(), /Missing tables: main\.gone\.orders/);
  } finally { await ui.close(); }
});
