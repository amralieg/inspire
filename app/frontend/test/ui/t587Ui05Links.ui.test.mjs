// T-587-UI-05 (REQ-587 W5): the Links step shows From, To and Found by per link (4-part names), declared keys first; a removed link stays
// removed across Back/Next and is written to draft.removed_links; an added link has source user. Written before the build; the builder
// may not edit this file. Neutral names only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const errors = (ui) => ui.pageErrors.filter((line) => !/status of 40[13]/.test(line));
const draftOf = async (page) => JSON.parse(await page.locator('output[aria-label="Wizard draft"]').innerText());
const side = (table, column) => ({ table: `main.s.${table}`, column });
const SUGGESTED = [
  { from: side('line', 'order_id'), to: side('orders', 'order_id'), source: 'matching column name' },
  { from: side('orders', 'customer_id'), to: side('customers', 'customer_id'), source: 'declared key' },
  { from: side('refunds', 'order_id'), to: side('orders', 'order_id'), source: 'matching column name' },
];
const COLUMNS = {
  'main.s.orders': ['order_id', 'customer_id'], 'main.s.customers': ['customer_id', 'name'],
  'main.s.line': ['line_id', 'order_id'], 'main.s.refunds': ['refund_id', 'order_id', 'customer_id'],
};
const TABLES = Object.keys(COLUMNS);
const mount = (asked) => (app) => app.post('/api/relationships', (req, res) => {
  asked.push(req.body);
  if (req.body.table) return res.json({ tables: Object.fromEntries(Object.entries(COLUMNS).map(([t, columns]) => [t, { columns }])), suggestions: [], metric_views: [] });
  return res.json({ suggestions: SUGGESTED, labels: {}, metric_views: [] });
});
const open = (draft, asked = []) => openUi('wizStep', {}, '&step=links', { mount: mount(asked), init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, draft) });

test('T-587-UI-05: each link shows From, To and Found by in 4-part names; declared first', async () => {
  const ui = await open({ tables: TABLES });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="links"]');
    await until(async () => (await step.locator('[data-wiz-link]').count()) === 3, 'three links show', 15000);
    const rows = await step.locator('[data-wiz-link]').evaluateAll((els) => els.map((el) => ({ from: el.getAttribute('data-link-from'), to: el.getAttribute('data-link-to'), by: el.getAttribute('data-link-by'), text: el.textContent })));
    assert.equal(rows[0].by, 'declared FK', 'the declared key is first');
    assert.equal(rows[0].from, 'main.s.orders.customer_id');
    assert.equal(rows[0].to, 'main.s.customers.customer_id');
    assert.ok(rows.slice(1).every((r) => r.by === 'name match'));
    for (const r of rows) assert.equal(r.from.split('.').length, 4, '4-part from');
    for (const h of ['From', 'To', 'Found by']) assert.ok((await step.innerText()).includes(h), `header ${h}`);
    assert.match(rows[0].text, /declared FK/);
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('T-587-UI-05: a removed link goes to draft.removed_links, and stays removed when the step is opened again (Back/Next)', async () => {
  const ui = await open({ tables: TABLES });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="links"]');
    await until(async () => (await step.locator('[data-wiz-link]').count()) === 3, 'three links show', 15000);
    await step.locator('[data-wiz-link][data-link-from="main.s.refunds.order_id"]').getByRole('button', { name: /Remove/ }).click();
    await until(async () => (await step.locator('[data-wiz-link]').count()) === 2, 'the removed link leaves the list');
    const draft = await draftOf(page);
    assert.deepEqual(draft.removed_links.map((l) => `${l.from}>${l.to}`), ['main.s.refunds.order_id>main.s.orders.order_id']);
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
  // Back/Next: the step opens again with the saved draft; the backend suggests the same link again.
  const again = await open({ tables: TABLES, removed_links: [{ from: 'main.s.refunds.order_id', to: 'main.s.orders.order_id' }] });
  try {
    const step = again.page.locator('[data-wiz-step="links"]');
    await until(async () => (await step.locator('[data-wiz-link]').count()) === 2, 'two links show', 15000);
    assert.equal(await step.locator('[data-wiz-link][data-link-from="main.s.refunds.order_id"]').count(), 0, 'the removed link is not back');
    const draft = await draftOf(again.page);
    assert.equal(draft.removed_links.length, 1, 'still recorded as removed');
  } finally { await again.close(); }
});

test('T-587-UI-05: an added link has source user and 4-part names', async () => {
  const ui = await open({ tables: TABLES });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="links"]');
    await until(async () => (await step.locator('[data-wiz-link]').count()) === 3, 'three links show', 15000);
    const joins = step.locator('[data-wiz-joins]');
    await joins.locator('[data-wiz-join-add]').click();
    await joins.locator('[data-list="source"]').getByRole('button', { name: 'refunds', exact: true }).click();
    await joins.locator('[data-list="target"]').getByRole('button', { name: 'customers', exact: true }).click();
    await joins.locator('[data-link-open]').click();
    const link = page.getByRole('dialog', { name: 'Link refunds to customers' });
    await link.locator('ul[aria-label="Columns of refunds"]').getByRole('button', { name: 'customer_id', exact: true }).click();
    await link.locator('ul[aria-label="Columns of customers"]').getByRole('button', { name: 'customer_id', exact: true }).click();
    await link.getByRole('button', { name: 'Link', exact: true }).click();
    await link.getByRole('button', { name: 'Close', exact: true }).click();
    await joins.locator('[data-wiz-join-add]').click();
    await until(async () => (await step.locator('[data-wiz-link]').count()) === 4, 'the added link is listed');
    const row = step.locator('[data-wiz-link][data-link-from="main.s.refunds.customer_id"]');
    assert.equal(await row.getAttribute('data-link-to'), 'main.s.customers.customer_id');
    assert.equal(await row.getAttribute('data-link-by'), 'added by you');
    const added = (await draftOf(page)).joins.find((j) => j.from.table === 'main.s.refunds' && j.from.column === 'customer_id');
    assert.equal(added.source, 'user');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

// REQ-602 / T-602-01 (c19_602): the Links wait shows a progress bar with done of total from the server count (the request carries a
// progress id, the step polls GET /api/inspire/labels/progress for it), and the bar moves.
test('T-602-01: while the links are read the Links step shows a progress bar with done of total that moves (fails on 0b97ccde9)', async () => {
  const bodies = [];
  const polled = [];
  let reads = 0;
  const mountWait = (app) => {
    app.post('/api/relationships', (req) => { bodies.push(req.body); });
    app.get('/api/inspire/labels/progress', (req, res) => {
      polled.push(String(req.query.session_id));
      reads += 1;
      res.json({ session_id: String(req.query.session_id), done: Math.min(reads, 2), total: 3, state: 'labelling' });
    });
  };
  const ui = await openUi('wizStep', {}, '&step=links', { mount: mountWait, init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { tables: TABLES }) });
  try {
    const step = ui.page.locator('[data-wiz-step="links"]');
    const bar = step.getByRole('progressbar');
    await until(async () => (await bar.count()) === 1 && (await bar.getAttribute('aria-valuemax')) === '3', 'the Links wait shows a bar that knows the total (3)', 15000);
    const first = Number(await bar.getAttribute('aria-valuenow'));
    await until(async () => Number(await bar.getAttribute('aria-valuenow')) > first, 'the bar moves as the server counts', 15000);
    assert.match(await step.innerText(), /\d of 3/, 'the count is written beside the bar');
    assert.match(await step.locator('[data-busy-hint]').innerText(), /about a minute/, 'V5: the wait says it takes about a minute');
    assert.ok(bodies[0] && String(bodies[0].progress_id || '').length > 0, 'the links request carries a progress id');
    assert.ok(polled.includes(String(bodies[0].progress_id)), 'the step polls the progress of that id');
  } finally { await ui.close(); }
});

// V5 (RC11D-B2b): before the server has counted anything the Links bar still carries aria-valuenow, min and max.
test('V5: the Links progressbar has aria-valuenow, aria-valuemin and aria-valuemax before a count arrives', async () => {
  const mountWait = (app) => {
    app.post('/api/relationships', () => {});
    app.get('/api/inspire/labels/progress', (req, res) => res.json({ session_id: String(req.query.session_id), done: 0, total: 0, state: 'labelling' }));
  };
  const ui = await openUi('wizStep', {}, '&step=links', { mount: mountWait, init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { tables: TABLES }) });
  try {
    const bar = ui.page.locator('[data-wiz-step="links"]').getByRole('progressbar');
    await bar.waitFor({ timeout: 15000 });
    for (const a of ['aria-valuenow', 'aria-valuemin', 'aria-valuemax']) assert.notEqual(await bar.getAttribute(a), null, `${a} is set`);
  } finally { await ui.close(); }
});

// RC11K-K00-01 / K00-02 mount the whole StartWizard (the Start page's dialog, as c38WizJoins does) and walk Start > Data > Classify > Links.
// The walk's data; `pad` lengthens every column name (live names are long, a link's From and To are table.column in mono text).
const fullData = (pad = '', many = 0) => {
  const cols = Object.fromEntries(Object.entries(COLUMNS).map(([t, cs]) => [t, cs.map((c) => pad + c)]));
  const bulk = Array.from({ length: many }, (_, i) => ({ from: side('line', `${pad}c${i}`), to: side('orders', `${pad}c${i}`), source: 'matching column name' }));
  const suggested = [...SUGGESTED, ...bulk].map((l) => ({ ...l, from: { ...l.from, column: pad + l.from.column }, to: { ...l.to, column: pad + l.to.column } }));
  const state = {
    sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [],
    catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': ['orders', 'customers', 'line', 'refunds'] },
    columnsByTable: Object.fromEntries(Object.entries(cols).map(([t, cs]) => [t, cs.map((c, i) => ({ column_name: c, data_type: 'BIGINT', ordinal_position: i + 1 }))])),
    statements: {}, primaryKeys: [],
  };
  const tree = { catalogs: [{ fqn: 'main', level: 'catalog', in: true, reason: '', children: [{ fqn: 'main.s', level: 'schema', in: true, reason: '', children: TABLES.map((fqn) => ({ fqn, level: 'table', in: true, reason: '', comment: '', children: [] })) }] }] };
  const fullMount = (app) => {
    app.post('/api/relationships', (req, res) => res.json(req.body.table
      ? { tables: Object.fromEntries(Object.entries(cols).map(([t, columns]) => [t, { columns }])), suggestions: [], metric_views: [] }
      : { suggestions: suggested, labels: {}, metric_views: [] }));
    app.post('/api/inspire/scope/classify', (_req, res) => res.json(tree));
    app.post('/api/inspire/domains/propose', (_req, res) => res.json({ domains: [{ name: 'Sales', tables: TABLES, subdomains: [] }] }));
  };
  return { state, fullMount };
};
const nextBtn = (dialog) => dialog.getByRole('button', { name: 'Next', exact: true });
const idleNext = (dialog, what) => until(async () => !(await nextBtn(dialog).isDisabled()), what, 20000);
async function wizardAtLinks(pad = '', many = 0) {
  const { state, fullMount } = fullData(pad, many);
  const ui = await openUi('choose', state, '', { mount: fullMount });
  const { page } = ui;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('[data-start-new]').first().click();
  const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  await dialog.locator('[data-wiz-path="discover"]').click();
  await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
  await nextBtn(dialog).click();
  const data = dialog.locator('[data-wiz-step="data"]');
  await data.waitFor({ timeout: 15000 });
  await data.locator('[data-wiz-kind="choose"]').click();
  await data.getByRole('button', { name: 'Expand main', exact: true }).click();
  await data.getByRole('button', { name: 'Expand main.s', exact: true }).click();
  await data.getByRole('checkbox', { name: 'main.s', exact: true }).check();
  await idleNext(dialog, 'Next on after the picks');
  await nextBtn(dialog).click();
  const tree = dialog.locator('[data-wiz-step="tree"]');
  await tree.waitFor({ timeout: 15000 });
  await tree.locator('[data-tree-totals]').waitFor({ timeout: 15000 });
  await idleNext(dialog, 'Classify is ready');
  await nextBtn(dialog).click();
  await dialog.locator('[data-wiz-step="links"]').waitFor({ timeout: 15000 });
  return { ui, page, dialog, step: dialog.locator('[data-wiz-step="links"]') };
}

// RC11K-K00-01 (1440x900): the Links table fits the dialog; From, To and Found by are all inside the dialog's right edge.
test('RC11K-K00-01: at 1440x900 the Links table fits the dialog, and Found by is visible without scrolling', async () => {
  const w = await wizardAtLinks('customer_account_reference_identifier_for_the_billing_system_'.repeat(3));
  const { page, dialog, step } = w;
  try {
    await until(async () => (await step.locator('[data-wiz-link]').count()) === 3, 'three links show', 15000);
    const box = await dialog.boundingBox();
    const found = await page.getByRole('table', { name: 'Links kept' }).getByRole('columnheader', { name: 'Found by' }).boundingBox();
    assert.ok(found, 'the Found by column is rendered');
    assert.ok(found.x + found.width <= box.x + box.width, `Found by ends at ${found.x + found.width}, dialog ends at ${box.x + box.width}`);
    assert.deepEqual(errors(w.ui), []);
  } finally { await w.ui.close(); }
});

// RC11K-K00-02: Back on Links leaves the step within 4 s, and the step after Remove does not block it.
test('RC11K-K00-02: after a Remove, Back leaves Links for Classify within 4 s', async () => {
  const { ui, page, dialog, step } = await wizardAtLinks();
  try {
    await until(async () => (await step.locator('[data-wiz-link]').count()) === 3, 'three links show', 15000);
    await step.locator('[data-wiz-link]').first().getByRole('button', { name: /Remove/ }).click();
    await until(async () => (await step.locator('[data-wiz-link]').count()) === 2, 'the removed link leaves the list');
    await dialog.getByRole('button', { name: 'Back', exact: true }).click();
    await until(async () => step.first().isHidden(), 'Back leaves the Links step', 4000);
    assert.equal(await dialog.locator('[data-wiz-step="tree"]').isVisible(), true, 'Back shows Classify');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

// REQ-639: the Links step always says what it did: "Found N links in M tables" or "No links found in M tables" with what was checked, never a blank step;
// and a suggestion whose table names differ only in case from the picked names is still listed.
test('REQ-639: Links says how many links it found in how many tables, or none found and what it checked (must-fail on f5a780647)', async () => {
  for (const [suggestions, want] of [[SUGGESTED, /Found 3 links in 4 tables/], [[], /No links found in 4 tables/]]) {
    const ui = await openUi('wizStep', {}, '&step=links', { mount: (app) => app.post('/api/relationships', (_req, res) => res.json({ suggestions, labels: {}, metric_views: [] })), init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { tables: TABLES }) });
    try {
      const summary = ui.page.locator('[data-wiz-step="links"] [data-wiz-links-summary]');
      await summary.waitFor({ timeout: 15000 });
      await until(async () => want.test(await summary.innerText()), `the summary reads ${want}`, 15000);
      assert.match(await summary.innerText(), /declared keys/i, 'the summary says what was checked');
      assert.ok(await summary.isVisible(), 'the summary is visible');
      assert.deepEqual(errors(ui), []);
    } finally { await ui.close(); }
  }
});

test('REQ-639: a link whose table names differ in case from the picked tables still shows (must-fail on f5a780647)', async () => {
  const upper = TABLES.map((t) => t.replace('main.s.', 'Main.S.'));
  const ui = await openUi('wizStep', {}, '&step=links', { mount: mount([]), init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { tables: upper }) });
  try {
    const step = ui.page.locator('[data-wiz-step="links"]');
    await until(async () => (await step.locator('[data-wiz-link]').count()) === 3, 'three links show for Main.S.* picks', 15000);
  } finally { await ui.close(); }
});

test('RC11K5-K00-02: 3000 name-match links render as a capped list with the count, and Add a link stays responsive (needs serverless ui)', async () => {
  const many = Array.from({ length: 3000 }, (_, i) => ({ from: side(`t${i}`, 'owner_no'), to: side('orders', 'owner_no'), source: 'matching column name' }));
  const app = (a) => a.post('/api/relationships', (req, res) => res.json(req.body.table ? { tables: {}, suggestions: [], metric_views: [] } : { suggestions: many, labels: {}, metric_views: [] }));
  const ui = await openUi('wizStep', {}, '&step=links', { mount: app, init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { tables: TABLES }) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="links"]');
    await until(async () => (await step.locator('[data-wiz-link]').count()) > 0, 'links show', 15000);
    assert.ok((await step.locator('[data-wiz-link]').count()) <= 200, 'at most 200 rows are drawn');
    assert.match(await step.locator('[data-wiz-links-summary]').innerText(), /3000 links/);
    assert.match(await step.locator('[data-wiz-links-capped]').innerText(), /200 of 3000/);
    const t0 = Date.now();
    await step.locator('[data-wiz-join-add]').click();
    await step.locator('[data-relationships]').waitFor({ timeout: 4000 });
    assert.ok(Date.now() - t0 < 4000, 'Add a link opens within 4 s');
    assert.ok((await step.locator('[data-relationship]').count()) <= 200, 'the add panel draws at most 200 rows');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});
