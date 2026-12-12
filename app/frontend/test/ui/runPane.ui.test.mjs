// RUN-3: a click on a run opens a resizable side pane (summary, priority graph, value, saved discovery cost, actions).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const RUNS = [
  { plan_id: 'p-done', session_id: 7, domain: 'Sales', status: 'done', core_tables: ['a.b.c'] },
  { plan_id: 'p-run', session_id: 8, domain: 'Ops', status: 'running', core_tables: ['a.b.d'] },
  { plan_id: 'p-arch', session_id: 9, domain: 'Old', status: 'done', archived: true, core_tables: [] },
];
const RESULTS = { executive_summary: 'Eleven use cases found.', domains: [{ domain_name: 'Sales', use_cases: [{ No: 'S1', Priority: 'High' }, { No: 'S2', Priority: 'Low' }] }] };
const posts = [];
let refuse = false;
function mount(app) {
  app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: RUNS }));
  app.get('/api/inspire/results', (_req, res) => res.json({ found: true, results: RESULTS }));
  app.get('/api/inspire/runplans/saved_cost', (req, res) => res.json({ saved: 1234.5, manual_estimate: 1500, actual_cost: 265.5, formula: 'tables x hours x rate - actual cost', inputs: { tables: 3, hours_per_table: 2, hourly_rate: 250 } }));
  app.get('/api/inspire/runplans/assets', (_req, res) => res.json({ apps: ['app-one'], dashboards: ['dash-one', 'dash-two'], genie: [] }));
  for (const verb of ['archive', 'restore', 'delete', 'cancel']) {
    app.post(`/api/inspire/runplans/${verb}`, (req, res) => { posts.push([verb, req.body]); return refuse ? res.status(409).json({ error: 'Run is busy right now' }) : res.json({ ok: true }); });
  }
}
const open = async (id = 'p-done') => {
  const ui = await openUi('runs', {}, '', { mount });
  await ui.page.locator(`[data-run-row="${id}"]`).waitFor({ timeout: 15000 });
  await ui.page.evaluate(() => localStorage.clear());
  await ui.page.locator(`[data-run-row="${id}"]`).click();
  await ui.page.locator('[data-side-pane]').waitFor({ timeout: 10000 });
  return ui;
};
const width = (page) => page.evaluate(() => Math.round(document.querySelector('[data-side-pane]').getBoundingClientRect().width));

test('RUN-3: a click opens the pane with summary, priority graph, value and the saved cost with formula and every input', async () => {
  const ui = await open();
  try {
    const pane = ui.page.locator('[data-side-pane]');
    await pane.locator('[data-run-summary]').getByText('Eleven use cases found.').waitFor({ timeout: 10000 });
    await pane.locator('[data-run-priority]').getByText('Sales').first().waitFor();
    await pane.locator('[data-run-value-section]').waitFor();
    assert.match(await pane.locator('[data-saved-formula]').innerText(), /tables x hours x rate/);
    for (const k of ['manual_estimate', 'actual_cost', 'tables', 'hours_per_table', 'hourly_rate']) assert.equal(await pane.locator(`[data-saved-input="${k}"]`).count(), 1, k);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('RUN-3: drag and keyboard resize, clamped, and the width persists across a reload', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    const handle = page.locator('[data-side-pane-resizer]');
    const w0 = await width(page);
    const box = await handle.boundingBox();
    await page.mouse.move(box.x + 4, box.y + 200);
    await page.mouse.down();
    await page.mouse.move(box.x - 96, box.y + 200, { steps: 4 });
    await page.mouse.up();
    assert.ok((await width(page)) > w0 + 50, 'dragging left widens it');
    await handle.focus();
    await page.keyboard.press('Home');
    assert.equal(await width(page), 360);
    await page.keyboard.press('ArrowLeft');
    assert.equal(await width(page), 392);
    await page.keyboard.press('End');
    assert.equal(await width(page), 1008);
    await page.keyboard.press('Home');
    await until(async () => (await page.evaluate(() => Object.values(localStorage).includes('360'))), 'the width is saved');
    await page.reload();
    await page.locator('[data-run-row="p-done"]').click();
    await page.locator('[data-side-pane]').waitFor({ timeout: 10000 });
    assert.equal(await width(page), 360);
  } finally { await ui.close(); }
});

test('RUN-3: Escape and the Close button close the pane and return focus to the row', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    const inRow = () => page.evaluate(() => !!document.activeElement?.closest('[data-run-row="p-done"]'));
    await page.keyboard.press('Escape');
    await page.locator('[data-side-pane]').waitFor({ state: 'detached', timeout: 5000 });
    assert.equal(await inRow(), true, 'Escape returns focus to the run row, not the page body');
    await page.locator('[data-run-row="p-done"]').click();
    await page.locator('[data-side-pane]').getByRole('button', { name: 'Close', exact: true }).click();
    await page.locator('[data-side-pane]').waitFor({ state: 'detached', timeout: 5000 });
    assert.equal(await inRow(), true, 'Close returns focus to the run row, not the page body');
    assert.equal(await page.evaluate(() => document.querySelector('[data-run-row="p-done"]').inert), false, 'the page is live again');
  } finally { await ui.close(); }
});

test('RUN-3: at 390x844 the pane is a full-width sheet and the actions are in view, not covered', async () => {
  const ui = await openUi('runs', {}, '', { mount });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('[data-run-row="p-done"]').click();
    await page.locator('[data-side-pane]').waitFor({ timeout: 10000 });
    assert.equal(await width(page), 390);
    for (const name of ['Open', 'Archive', 'Delete']) {
      const b = await page.locator('[data-side-pane-actions]').getByRole('button', { name, exact: true }).boundingBox();
      assert.ok(b && b.y >= 0 && b.y + b.height <= 844 && b.x >= 0 && b.x + b.width <= 390, `${name} is in the viewport`);
    }
    const covered = await page.evaluate(() => { const b = document.querySelector('[data-side-pane-actions] button').getBoundingClientRect(); const at = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return !at.closest('[data-side-pane-actions]'); });
    assert.equal(covered, false);
  } finally { await ui.close(); }
});

test('RUN-3: actions are enabled per state', async () => {
  const enabled = async (id) => {
    const ui = await open(id);
    try {
      const out = {};
      for (const n of ['Open', 'Archive', 'Restore', 'Cancel', 'Delete']) out[n] = await ui.page.locator('[data-side-pane-actions]').getByRole('button', { name: n, exact: true }).isEnabled();
      return out;
    } finally { await ui.close(); }
  };
  assert.deepEqual(await enabled('p-done'), { Open: true, Archive: true, Restore: false, Cancel: false, Delete: true });
  assert.deepEqual(await enabled('p-run'), { Open: true, Archive: false, Restore: false, Cancel: true, Delete: false });
  assert.deepEqual(await enabled('p-arch'), { Open: false, Archive: false, Restore: true, Cancel: false, Delete: true });
});

test('RUN-3: Delete lists the assets and says they are NOT removed; a refusal shows its error text', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    await page.locator('[data-side-pane-actions]').getByRole('button', { name: 'Delete', exact: true }).click();
    const dialog = page.locator('[data-run-delete]');
    await dialog.waitFor({ timeout: 10000 });
    await dialog.locator('[data-run-assets="Apps"]').getByText('app-one').waitFor({ timeout: 10000 });
    await dialog.locator('[data-run-assets="Dashboards"]').getByText('dash-two').waitFor();
    assert.match(await dialog.innerText(), /NOT removed/);
    refuse = true;
    await dialog.getByRole('button', { name: 'Delete run' }).click();
    await dialog.getByText('Run is busy right now').waitFor({ timeout: 10000 });
    assert.deepEqual(posts.at(-1), ['delete', posts.at(-1)[1]]);
    assert.equal(posts.at(-1)[1].planId, 'p-done');
    refuse = false;
  } finally { await ui.close(); }
});
