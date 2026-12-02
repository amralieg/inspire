// d2 acceptance (REQ-587 W4, T-587-UI-04): the classification tree step. Expand catalog -> schema -> table, every node shows in/out and a
// reason, every excluded node its table count, an override updates "N in, M out, Overrides: K" at once, a 0-table business catalog warns,
// and the export lands in draft.tree. Written by the d2 planner; the d2 builder may not edit this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const t = (schema, name, inn, reason = 'Business table', extra = {}) => ({ level: 'table', name, fqn: `${schema}.${name}`, in: inn, reason, tables: 1, ...extra });
const RESULT = {
  partial: false,
  catalogs: [
    { level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 4, children: [
      { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 3, children: [
        t('main.sales', 'orders', true), t('main.sales', 'order_copy', false, 'Dev or test copy'), t('main.sales', 'mystery', true, 'unsure, kept', { unsure: true }),
      ] },
      { level: 'schema', name: 'audit', fqn: 'main.audit', kind: 'technical', in: false, reason: 'Technical schema', tables: 1, children: [
        t('main.audit', 'a1', false, 'Schema left out', { inherited: true }),
      ] },
    ] },
    { level: 'catalog', name: 'solo', fqn: 'solo', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 1, children: [
      { level: 'schema', name: 'logs', fqn: 'solo.logs', kind: 'technical', in: false, reason: 'Technical schema', tables: 1, children: [
        t('solo.logs', 'l1', false, 'Schema left out', { inherited: true }),
      ] },
    ] },
  ],
};
// The server asks about the picks only (backend d2ScopeClassify): the mock answers like it, keeping a pick, what is under it and its parents.
const narrow = (result, picks) => {
  if (!picks || !picks.length) return result;
  const go = (list) => (list || []).flatMap((n) => {
    if (picks.some((p) => n.fqn === p || n.fqn.startsWith(`${p}.`))) return [n];
    const kids = go(n.children);
    return kids.length ? [{ ...n, children: kids, tables: kids.reduce((sum, k) => sum + (k.level === 'table' ? 1 : Number(k.tables) || 0), 0) }] : [];
  });
  return { ...result, catalogs: go(result.catalogs) };
};
const mountOf = (result, seen = []) => (app) => app.post('/api/inspire/scope/classify', (req, res) => { seen.push(req.body); res.json(narrow(result, req.body.picks)); });
const draftOf = async (page) => JSON.parse(await page.locator('output[aria-label="Wizard draft"]').innerText());
const errors = (ui) => ui.pageErrors.filter((line) => !/status of 40[13]/.test(line));

async function open(result = RESULT, seen = []) {
  const ui = await openUi('wizStep', {}, '&step=tree', { mount: mountOf(result, seen) });
  const step = ui.page.locator('[data-wiz-step="tree"]');
  await step.locator('[data-tree-totals]').waitFor({ timeout: 15000 });
  return { ui, step };
}
const node = (step, fqn) => step.locator(`[data-tree-node="${fqn}"]`);
const expand = (step, fqn) => step.locator(`[data-tree-expand="${fqn}"]`).click();

test('T-587-UI-04: the tree shows catalogs, then schemas, then tables, each with in/out and a reason; excluded nodes show their table count (must-fail on the base)', async () => {
  const seen = [];
  const { ui, step } = await open(RESULT, seen);
  try {
    assert.equal(seen.length, 1, 'one classify request');
    assert.ok(seen[0].warehouse_id, 'the request names the warehouse');
    assert.equal(await node(step, 'main').count(), 1);
    assert.equal(await node(step, 'main.sales').count(), 0, 'schemas show after the catalog is expanded');
    await expand(step, 'main');
    await expand(step, 'main.sales');
    for (const fqn of ['main', 'main.sales', 'main.audit', 'main.sales.orders', 'main.sales.order_copy', 'main.sales.mystery']) {
      const n = node(step, fqn);
      assert.equal(await n.count(), 1, `${fqn} is shown`);
      assert.ok((await n.locator('[data-tree-reason]').first().innerText()).trim().length > 0, `${fqn} shows a reason`);
    }
    assert.equal(await node(step, 'main.sales.orders').getByRole('checkbox').isChecked(), true);
    assert.equal(await node(step, 'main.sales.order_copy').getByRole('checkbox').isChecked(), false);
    assert.match(await node(step, 'main.audit').locator('[data-tree-count]').innerText(), /1 table/);
    assert.match(await node(step, 'main.audit').locator('[data-tree-reason]').first().innerText(), /Technical schema/);
    assert.match(await node(step, 'main.sales.mystery').locator('[data-tree-reason]').first().innerText(), /unsure, kept/);
    assert.equal(await node(step, 'main.sales.mystery').getByRole('checkbox').isChecked(), true, 'an unsure node is included');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('T-587-UI-04: an override updates the totals line at once and the draft holds the exclusions (must-fail on the base)', async () => {
  const { ui, step } = await open();
  try {
    const totals = step.locator('[data-tree-totals]');
    assert.equal((await totals.innerText()).trim(), '2 in, 3 out, 0 changed by you');
    await expand(step, 'main');
    await expand(step, 'main.sales');
    await node(step, 'main.sales.order_copy').getByRole('checkbox').check();
    assert.equal((await totals.innerText()).trim(), '3 in, 2 out, 1 changed by you');
    await node(step, 'main.sales.orders').getByRole('checkbox').uncheck();
    assert.equal((await totals.innerText()).trim(), '2 in, 3 out, 2 changed by you');
    const draft = await draftOf(ui.page);
    const nodes = (draft.tree || []).map((e) => e.node).sort();
    assert.deepEqual(nodes, ['main.audit', 'main.sales.orders', 'solo.logs']);
    assert.equal(draft.tree.find((e) => e.node === 'main.sales.orders').overridden_by_user, true);
    assert.equal(await ui.page.locator('output[aria-label="Step ready"]').innerText(), 'yes');
  } finally { await ui.close(); }
});

test('T-587-UI-04: a business catalog left with 0 tables shows a warning that clears when a table is switched in (must-fail on the base)', async () => {
  const { ui, step } = await open();
  try {
    const warn = step.locator('[data-tree-warning]');
    assert.equal(await warn.count(), 1);
    assert.match(await warn.innerText(), /solo/);
    await expand(step, 'solo');
    await expand(step, 'solo.logs');
    await node(step, 'solo.logs.l1').getByRole('checkbox').check();
    assert.equal(await step.locator('[data-tree-warning]').count(), 0);
  } finally { await ui.close(); }
});

test('T-587-UI-04: a partial answer is labelled, and a failed request shows a plain message with Try again (must-fail on the base)', async () => {
  const { ui, step } = await open({ ...RESULT, partial: true, partial_note: 'Stopped after 90 seconds; 3 schemas are not classified yet.' });
  try {
    assert.match(await step.locator('[data-tree-partial]').innerText(), /Stopped after 90 seconds/);
  } finally { await ui.close(); }
  const bad = await openUi('wizStep', {}, '&step=tree', { mount: (app) => app.post('/api/inspire/scope/classify', (_req, res) => res.status(502).json({ error: 'The model did not answer. Try again.' })) });
  try {
    const s = bad.page.locator('[data-wiz-step="tree"]');
    await s.getByRole('button', { name: 'Try again' }).waitFor({ timeout: 15000 });
    assert.match(await s.getByRole('alert').innerText(), /did not answer/);
  } finally { await bad.close(); }
});

test('RC1-W2-07: a catalog listed without its tables counts its table total in the header, and the warning agrees with the row', async () => {
  const bare = { partial: false, catalogs: [
    { level: 'catalog', name: 'bare_in', fqn: 'bare_in', env: 'prod', kind: 'business', in: true, reason: 'unsure, kept', tables: 2, children: [] },
    { level: 'catalog', name: 'bare_out', fqn: 'bare_out', env: 'dev', kind: 'business', in: false, reason: 'Dev or test copy', tables: 5, children: [] },
  ] };
  const { ui, step } = await open(bare);
  try {
    assert.equal((await step.locator('[data-tree-totals]').innerText()).trim(), '2 in, 5 out, 0 changed by you');
    assert.equal(await step.locator('[data-tree-warning]').count(), 0, 'a catalog whose row shows In, 2 tables has no 0-tables warning');
  } finally { await ui.close(); }
});

test('RC2-W2-02: a catalog row with some tables switched out shows its partial state and an indeterminate tick (must-fail on the base)', async () => {
  const tt = (name) => t('c.s', name, true);
  const part = { partial: false, catalogs: [
    { level: 'catalog', name: 'c', fqn: 'c', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 3, children: [
      { level: 'schema', name: 's', fqn: 'c.s', kind: 'business', in: true, reason: 'Business schema', tables: 3, children: [tt('a'), tt('b'), tt('c')] },
    ] },
  ] };
  const { ui, step } = await open(part);
  try {
    const state = (fqn) => node(step, fqn).locator('[data-tree-state]').innerText();
    const mixed = (fqn) => node(step, fqn).getByRole('checkbox').evaluate((el) => el.indeterminate);
    assert.equal((await state('c')).trim(), 'In');
    assert.equal(await mixed('c'), false);
    await expand(step, 'c');
    await expand(step, 'c.s');
    await node(step, 'c.s.a').getByRole('checkbox').uncheck();
    assert.match(await state('c'), /In, 2 of 3 tables/);
    assert.match(await state('c.s'), /In, 2 of 3 tables/);
    assert.equal(await mixed('c'), true);
    await node(step, 'c.s.a').getByRole('checkbox').check();
    assert.equal((await state('c')).trim(), 'In');
  } finally { await ui.close(); }
});

// REQ-601 / T-601-01: an Out list of the tables Inspire left out (searchable), each brought back In by a tick; Select all / Deselect all over the tree.
test('T-601-01: the Out list shows the left-out tables, searches them, brings one back In; Select all / Deselect all work (must-fail on the base)', async () => {
  const { ui, step } = await open();
  try {
    const out = step.locator('[data-tree-out]');
    assert.deepEqual((await out.locator('[data-tree-out-row]').evaluateAll((els) => els.map((e) => e.getAttribute('data-tree-out-row')))).sort(), ['main.audit.a1', 'main.sales.order_copy', 'solo.logs.l1']);
    await out.getByRole('searchbox').fill('order');
    assert.equal(await out.locator('[data-tree-out-row]').count(), 1);
    await out.getByRole('checkbox', { name: 'Bring back main.sales.order_copy' }).click();
    assert.equal((await step.locator('[data-tree-totals]').innerText()).trim(), '3 in, 2 out, 1 changed by you');
    await out.getByRole('searchbox').fill('');
    assert.equal(await out.locator('[data-tree-out-row]').count(), 2, 'the table that came back In leaves the Out list');
    await step.getByRole('button', { name: 'Select all', exact: true }).click();
    assert.match((await step.locator('[data-tree-totals]').innerText()).trim(), /^5 in, 0 out/);
    assert.equal(await out.locator('[data-tree-out-row]').count(), 0);
    await step.getByRole('button', { name: 'Deselect all' }).click();
    assert.match((await step.locator('[data-tree-totals]').innerText()).trim(), /^0 in, 5 out/);
    assert.equal(await out.locator('[data-tree-out-row]').count(), 5);
  } finally { await ui.close(); }
});

// REQ-602 / T-602-01: the Classify wait is a real progress bar with the time so far, never a fixed duration.
test('T-602-01: while Classify runs there is a progress bar and the time so far, and no "up to a minute" text (must-fail on the base)', async () => {
  const ui = await openUi('wizStep', {}, '&step=tree', { mount: (app) => app.post('/api/inspire/scope/classify', () => {}) });
  try {
    const step = ui.page.locator('[data-wiz-step="tree"]');
    await step.getByRole('progressbar').waitFor({ timeout: 15000 });
    await step.locator('[data-busy-still]').waitFor({ timeout: 15000 });
    assert.match(await step.innerText(), /\d+ s so far/);
    assert.doesNotMatch(await step.innerText(), /minute/);
  } finally { await ui.close(); }
});

// REQ-602 / T-602-01 (c19_602): the Classify bar is a real count. The request carries a progress id; the step polls the progress of that
// id (GET /api/inspire/labels/progress, the launch labelling counter) and the bar shows done of total and moves as the server counts.
test('T-602-01: the Classify bar shows the server count, done of total, and it moves while the classification runs (fails on 0b97ccde9)', async () => {
  const bodies = [];
  const polled = [];
  let reads = 0;
  const mount = (app) => {
    app.post('/api/inspire/scope/classify', (req) => { bodies.push(req.body); });
    app.get('/api/inspire/labels/progress', (req, res) => {
      polled.push(String(req.query.session_id));
      reads += 1;
      res.json({ session_id: String(req.query.session_id), done: Math.min(reads, 3), total: 4, state: 'labelling' });
    });
  };
  const ui = await openUi('wizStep', {}, '&step=tree', { mount });
  try {
    const step = ui.page.locator('[data-wiz-step="tree"]');
    const bar = step.getByRole('progressbar');
    await until(async () => (await bar.count()) === 1 && (await bar.getAttribute('aria-valuemax')) === '4', 'the bar knows the total (4)', 15000);
    const first = Number(await bar.getAttribute('aria-valuenow'));
    await until(async () => Number(await bar.getAttribute('aria-valuenow')) > first, 'the bar moves as the server counts', 15000);
    assert.match(await step.innerText(), /\d of 4/, 'the count is written beside the bar');
    assert.match(await step.locator('[data-busy-hint]').innerText(), /about a minute/, 'V5: the wait says it takes about a minute');
    assert.ok(bodies[0] && String(bodies[0].progress_id || '').length > 0, 'the classify request carries a progress id');
    assert.ok(polled.includes(String(bodies[0].progress_id)), 'the step polls the progress of that id');
  } finally { await ui.close(); }
});

// RC11-B2-01: with Let me choose the step lists only what was picked (a table, or a schema or catalog and what is under it), never the whole catalog.
test('RC11-B2-01: on the choose path Classify shows only the picked tables and counts only them', async () => {
  const seen = [];
  const ui = await openUi('wizStep', {}, '&step=tree', { mount: mountOf(RESULT, seen), init: (page) => page.addInitScript(() => { window.__WIZ_DRAFT__ = { dataChoice: 'choose', chosen: ['main.sales.orders'] }; }) });
  try {
    const step = ui.page.locator('[data-wiz-step="tree"]');
    await step.locator('[data-tree-totals]').waitFor({ timeout: 15000 });
    assert.deepEqual(seen[0] && seen[0].picks, ['main.sales.orders'], 'the request carries the picks, so the server asks the model about them only');
    assert.equal(await node(step, 'solo').count(), 0, 'a catalog with no pick is not listed');
    await expand(step, 'main');
    assert.equal(await node(step, 'main.audit').count(), 0, 'a schema with no pick is not listed');
    await expand(step, 'main.sales');
    assert.equal(await node(step, 'main.sales.orders').count(), 1);
    assert.equal(await node(step, 'main.sales.order_copy').count(), 0, 'a table that was not picked is not listed');
    assert.match((await step.locator('[data-tree-totals]').innerText()).trim(), /^1 in, 0 out/);
  } finally { await ui.close(); }
});
