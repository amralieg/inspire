// REQ-584 (U9): the wizard suggests joins across the tables the person picked, pre-filled and removable, with "Add a join".
// The launch carries a removed suggestion as removed:true and an added join plain. Neutral names only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const errors = (ui) => ui.pageErrors.filter((line) => !/status of 40[13]/.test(line));
const next = (dialog) => dialog.getByRole('button', { name: 'Next', exact: true });
const side = (table, column) => ({ table: `main.s.${table}`, column });
const SUGGESTED = [
  { from: side('orders', 'customer_id'), to: side('customers', 'customer_id'), source: 'matching column name' },
  { from: side('refunds', 'order_id'), to: side('orders', 'order_id'), source: 'matching column name' },
  { from: side('refunds', 'customer_id'), to: side('customers', 'customer_id'), source: 'matching column name' },
];
const COLUMNS = {
  'main.s.orders': ['order_id', 'customer_id', 'amount'],
  'main.s.customers': ['customer_id', 'name'],
  'main.s.refunds': ['refund_id', 'order_id', 'customer_id'],
};
const STATE = {
  sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [],
  catalogs: ['main'],
  schemas: { main: ['s'] },
  tables: { 'main.s': ['orders', 'customers', 'refunds'] },
  columnsByTable: Object.fromEntries(Object.entries(COLUMNS).map(([t, cols]) => [t, cols.map((c, i) => ({ column_name: c, data_type: 'BIGINT', ordinal_position: i + 1 }))])),
  statements: {}, primaryKeys: [],
};

// REQ-600: the joins panel is the Links step (after Data and Classify); the classifier and domains answers carry the picked tables, and the launch is one launchPlan call.
const TREE = { catalogs: [{ fqn: 'main', level: 'catalog', in: true, reason: '', children: [{ fqn: 'main.s', level: 'schema', in: true, reason: '', children: Object.keys(COLUMNS).map((fqn) => ({ fqn, level: 'table', in: true, reason: '', comment: '', children: [] })) }] }] };
const withPlan = (fn) => (app) => {
  fn(app);
  app.post('/api/inspire/scope/classify', (_req, res) => res.json(TREE));
  app.post('/api/inspire/domains/propose', (_req, res) => res.json({ domains: [{ name: 'Sales', tables: Object.keys(COLUMNS), subdomains: [] }] }));
};
const init = (page) => page.addInitScript(() => {
  window.__launchCalls = [];
  window.__INSPIRE_RUN_PLAN_CLIENT__ = { launchPlan: async (runs, options) => { window.__launchCalls.push({ runs, options }); return { runs: [{ session_id: '7', run_id: '99' }] }; } };
});
// REQ-606: Start takes the path and the business name; Next opens Data, where the find|choose segmented choice sits.
const toChoose = async (dialog) => {
  await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
  await next(dialog).click();
  await dialog.locator('[data-wiz-path="discover"]').click();
  await next(dialog).click();
  const data = dialog.locator('[data-wiz-step="data"]');
  await data.waitFor({ timeout: 15000 });
  await data.locator('[data-wiz-kind="choose"]').click();
  return data;
};
const toLinks = async (dialog) => {
  await until(async () => !(await next(dialog).isDisabled()), 'Next on after the picks', 15000);
  await next(dialog).click();
  const tree = dialog.locator('[data-wiz-step="tree"]');
  await tree.waitFor({ timeout: 15000 });
  await tree.locator('[data-tree-totals]').waitFor({ timeout: 15000 });
  await until(async () => !(await next(dialog).isDisabled()), 'Classify is ready', 20000);
  await next(dialog).click();
  await dialog.locator('[data-wiz-step="links"]').waitFor({ timeout: 15000 });
};

// T-JOIN-03: the same walk whether the person ticks the three tables or the one schema holding them.
const PICKS = {
  'three tables': async (data) => { for (const t of ['orders', 'customers', 'refunds']) await data.getByRole('checkbox', { name: `main.s.${t}`, exact: true }).check(); },
  'the schema holding them': async (data) => { await data.getByRole('checkbox', { name: 'main.s', exact: true }).check(); },
};
for (const [pickName, pick] of Object.entries(PICKS)) test(`REQ-584: ${pickName} show suggested joins; one removed, one added; the Links step names them and the launch carries both`, async () => {
  const asked = [];
  const mount = (app) => app.post('/api/relationships', (req, res) => {
    asked.push(req.body);
    if (req.body.table) {
      return res.json({ tables: Object.fromEntries(Object.entries(COLUMNS).map(([t, columns]) => [t, { columns }])), suggestions: [], metric_views: [] });
    }
    return res.json({ suggestions: SUGGESTED, labels: {}, metric_views: [] });
  });
  const ui = await openUi('choose', STATE, '', { mount: withPlan(mount), init });
  const { page } = ui;
  try {
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    const data = await toChoose(dialog); // REQ-606: the name sits on Start, the choose|find choice on Data
    await data.getByRole('button', { name: 'Expand main', exact: true }).click();
    await data.getByRole('button', { name: 'Expand main.s', exact: true }).click();
    await pick(data);
    await idle(page);
    await toLinks(dialog); // REQ-600: the suggested joins are the Links step's rows

    const joins = dialog.locator('[data-wiz-joins]');
    await joins.waitFor({ timeout: 15000 });
    await until(async () => (await joins.locator('[data-wiz-link]').count()) === 3, 'three suggested joins show', 15000);
    assert.deepEqual([...asked.filter((b) => !b.table).at(-1).tables].sort(), Object.keys(COLUMNS).sort(), 'the last call asks about all three tables');

    // Remove one by keyboard (Enter on its button).
    const gone = 'refunds.customer_id → customers.customer_id';
    const removeButton = joins.getByRole('button', { name: 'Remove link main.s.refunds.customer_id to main.s.customers.customer_id' });
    await removeButton.focus();
    await page.keyboard.press('Enter');
    await until(async () => (await joins.locator('[data-wiz-link]').count()) === 2, 'the removed join leaves the list');
    assert.equal(await joins.locator(`[data-wiz-join-removed="${gone}"]`).count(), 1, 'a removed join stays listed, with Restore');

    // Add one by click: refunds.customer_id -> orders.customer_id (not suggested).
    await joins.locator('[data-wiz-join-add]').click();
    await joins.locator('[data-list="source"]').getByRole('button', { name: 'refunds', exact: true }).click();
    await joins.locator('[data-list="target"]').getByRole('button', { name: 'orders', exact: true }).click();
    await joins.locator('[data-link-open]').click();
    const link = page.getByRole('dialog', { name: 'Link refunds to orders' });
    await link.locator('ul[aria-label="Columns of refunds"]').getByRole('button', { name: 'customer_id', exact: true }).click();
    await link.locator('ul[aria-label="Columns of orders"]').getByRole('button', { name: 'customer_id', exact: true }).click();
    await link.getByRole('button', { name: 'Link', exact: true }).click();
    await link.getByRole('button', { name: 'Close', exact: true }).click();
    await joins.locator('[data-wiz-join-add]').click();
    await until(async () => (await joins.locator('[data-wiz-link]').count()) === 3, 'the added join is listed');
    // REQ-600: no Review step; the Links step names the kept join, the added join and the removed count
    assert.equal(await joins.locator('[data-wiz-link][data-link-from="main.s.orders.customer_id"][data-link-to="main.s.customers.customer_id"]').count(), 1, 'the list names a join kept');
    assert.equal(await joins.locator('[data-wiz-link][data-link-from="main.s.refunds.customer_id"][data-link-to="main.s.orders.customer_id"]').count(), 1, 'the list names the join added');
    assert.match(await joins.innerText(), /Removed \(1\)/);

    for (let i = 0; i < 3; i += 1) { await until(async () => !(await next(dialog).isDisabled()), 'Next on', 20000); await next(dialog).click(); } // Filters (REQ-642), Domains, Review & start
    const card = await dialog.locator('[data-wiz-step="review"]').innerText(); // T-JOIN-03: Review names the kept joins and the removed count
    assert.match(card, /3 links/, 'the count is the kept links');
    // RC11KF-K02-01 (06e78638e): the Review card shows counts only, never raw column names.
    assert.doesNotMatch(card, /orders\.customer_id → customers\.customer_id/, 'Review shows no raw name of a kept join');
    assert.doesNotMatch(card, /refunds\.customer_id → orders\.customer_id/, 'Review shows no raw name of the added join');
    assert.match(card, /\(1 removed\)/, 'Review says how many were removed');
    await dialog.locator('[data-wiz-start]').click();
    await until(async () => (await page.evaluate(() => window.__launchCalls.length)) === 1, 'one run was sent', 20000);
    const sent = (await page.evaluate(() => window.__launchCalls[0])).options.joins; // REQ-600: launchPlan carries the joins
    const name = (j) => `${j.from.table}.${j.from.column}>${j.to.table}.${j.to.column}`;
    const removed = sent.filter((j) => j.removed === true).map(name);
    assert.deepEqual(removed, ['main.s.refunds.customer_id>main.s.customers.customer_id'], 'the removed suggestion is sent as removed:true');
    const plain = sent.filter((j) => !('removed' in j)).map(name).sort();
    assert.deepEqual(plain, ['main.s.orders.customer_id>main.s.customers.customer_id', 'main.s.refunds.customer_id>main.s.orders.customer_id', 'main.s.refunds.order_id>main.s.orders.order_id'].sort(),
      'kept suggestions and the added join go out plain');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

// REQ-589 RC0-1-04: the review never says "No joins" while the suggestions are still coming, and Goals shows what was chosen.
test('RC0-1-04: the Links step says join suggestions are still loading, then shows them', async () => {
  let release;
  const gate = new Promise((r) => { release = r; });
  const mount = (app) => app.post('/api/relationships', async (req, res) => {
    if (req.body.table) return res.json({ tables: {}, suggestions: [], metric_views: [] });
    await gate;
    return res.json({ suggestions: SUGGESTED, labels: {}, metric_views: [] });
  });
  const ui = await openUi('choose', STATE, '', { mount: withPlan(mount) });
  const { page } = ui;
  try {
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    const data = await toChoose(dialog); // REQ-606: the name sits on Start, the choose|find choice on Data
    await data.getByRole('button', { name: 'Expand main', exact: true }).click();
    await data.getByRole('button', { name: 'Expand main.s', exact: true }).click();
    for (const t of ['orders', 'customers', 'refunds']) await data.getByRole('checkbox', { name: `main.s.${t}`, exact: true }).check();
    await toLinks(dialog); // REQ-600: the joins read runs from Classify; the Links step is where they show
    const joins = dialog.locator('[data-wiz-joins]');
    await dialog.locator('[data-wiz-joins-loading]').waitFor();
    let text = await joins.innerText();
    assert.match(text, /Looking for joins between your tables/, 'the step says the joins are still loading');
    assert.doesNotMatch(text, /No joins/, 'the step does not claim there are no joins');
    release();
    await until(async () => (await joins.locator('[data-wiz-link][data-link-from="main.s.orders.customer_id"][data-link-to="main.s.customers.customer_id"]').count()) === 1, 'the suggestions arrive on the Links step', 15000);
    text = await joins.innerText();
    assert.doesNotMatch(text, /Looking for joins/);
  } finally { release(); await ui.close(); }
});

// REQ-589 RC0-1-03: a slow catalog list says what it is doing (a spinning note, in the list), and the list shows the moment the answer arrives.
test('RC0-1-03: while /api/catalogs is slow the picker shows a Loading catalogs note, then the catalogs', async () => {
  let release;
  const gate = new Promise((r) => { release = r; });
  const mount = (app) => app.get('/api/catalogs', async (req, res, next) => { await gate; next(); });
  const ui = await openUi('choose', STATE, '', { mount });
  const { page } = ui;
  try {
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    await toChoose(dialog); // REQ-606: the name sits on Start, the choose|find choice on Data
    const note = dialog.locator('[data-wiz-step="data"]').getByText(/Loading (your )?catalogs/); // the grid's own note (the old picker's carried data-catalogs-loading)
    await note.waitFor({ timeout: 15000 });
    assert.match(await note.innerText(), /Loading (your )?catalogs/);
    assert.equal(await note.locator('svg.animate-spin, svg[class*="animate-spin"]').count(), 1, 'the note spins');
    release();
    await dialog.locator('[data-wiz-step="data"]').getByRole('checkbox', { name: 'main', exact: true }).waitFor({ timeout: 15000 });
    assert.equal(await note.count(), 0);
  } finally { release(); await ui.close(); }
});

// RC3-W2b-05 / RC3-W2b-04 (walk defects): the Links step says why no joins are suggested, and the Data step selection bar counts a catalog the scope counts do not list.
async function openData(mount) {
  const ui = await openUi('choose', STATE, '', { mount: withPlan(mount) });
  await ui.page.locator('[data-start-new]').first().click();
  const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  return { ui, dialog, data: await toChoose(dialog) };
}

test('RC3-W2b-05: when the App cannot read the picked tables the joins panel says so in one sentence, not only "No joins suggested"', async () => {
  const mount = (app) => app.post('/api/relationships', (req, res) => res.json({ suggestions: [], labels: {}, metric_views: [], unreadable: Object.keys(COLUMNS) }));
  const { ui, dialog, data } = await openData(mount);
  try {
    await data.getByRole('button', { name: 'Expand main', exact: true }).click();
    await data.getByRole('button', { name: 'Expand main.s', exact: true }).click();
    for (const t of ['orders', 'customers', 'refunds']) await data.getByRole('checkbox', { name: `main.s.${t}`, exact: true }).check();
    await toLinks(dialog); // REQ-600: the joins panel is the Links step
    const joins = dialog.locator('[data-wiz-joins]');
    await until(async () => /cannot read/i.test(await joins.innerText().catch(() => '')), 'the panel says the App cannot read the tables', 15000);
    assert.doesNotMatch(await joins.innerText(), /No joins suggested/);
  } finally { await ui.close(); }
});

test('RC3-W2b-04: the Data step selection bar shows the table count of a ticked catalog the scope counts do not list', async () => {
  const mount = (app) => app.get('/api/inspire/scope/counts', (req, res) => res.json({ catalogs: [] }));
  const { ui, dialog, data } = await openData(mount);
  try {
    await data.getByRole('checkbox', { name: 'main', exact: true }).check();
    await until(async () => !(await next(dialog).isDisabled()), 'Next on', 15000);
    // REQ-606: no side card; the Data step's selection bar shows the ticked catalog and its count
    const bar = dialog.locator('[data-wiz-selection-counts]');
    await until(async () => /1 catalog/.test(await bar.innerText()) && /3 tables/.test(await bar.innerText()), 'the selection bar shows the ticked catalog and "3 tables"', 15000);
  } finally { await ui.close(); }
});
