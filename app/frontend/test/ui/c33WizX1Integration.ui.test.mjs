// c33 integration acceptance (REQ-577, REQ-578, REQ-579): the three lanes together, run by the coordinator after merging A, B and C.
// Find path: Start, Business, Data (find, one catalog), Plan, Goals, Settings, Review and start -> one POST plan/start, no direct launch.
// Match path: Start, Your use cases, Data, Review and start -> one POST match/start, no direct launch. Red on every lane alone by design.
// Written by the c33 planner; no lane edits this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE, WIZ_TITLE_MATCH } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };
const errors = (ui) => ui.pageErrors.filter((line) => !/status of 40[13]/.test(line));
const next = (dialog) => dialog.getByRole('button', { name: /^(Next|Find suitable for me)$/ }); // the find-path Scope button carries its own name (RC5-APX-04)
const nextWhenReady = async (dialog, what) => {
  await until(async () => !(await next(dialog).isDisabled()), `${what} is ready`, 20000);
  await next(dialog).click();
};

const CLASSIFY = { partial: false, catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 2, children: [
  { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 2, children: [
    { level: 'table', name: 'orders', fqn: 'main.sales.orders', in: true, reason: 'Business table', tables: 1 },
    { level: 'table', name: 'invoices', fqn: 'main.sales.invoices', in: true, reason: 'Business table', tables: 1 },
  ] },
] }] };
const IN_TABLES = ['main.sales.orders', 'main.sales.invoices'];
const DOMAINS = { domains: [{ name: 'Order', tables: IN_TABLES, subdomains: [{ name: 'Order Capture', tables: IN_TABLES.slice(0, 1) }, { name: 'Order Billing', tables: IN_TABLES.slice(1) }] }] };

function mounts() {
  const launches = [];
  const mount = (app) => {
    app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 2 }] }));
    app.post('/api/inspire/scope/classify', (_req, res) => res.json(CLASSIFY));
    app.post('/api/relationships', (_req, res) => res.json({ suggestions: [] }));
    app.post('/api/inspire/domains/propose', (_req, res) => res.json(DOMAINS));
    app.post('/api/inspire/usecases/assign', (req, res) => res.json({ use_cases: (req.body.use_cases || []).map((u) => ({ ref: u.ref, domain: 'Order', tables: IN_TABLES, reason: 'Uses orders' })) }));
    app.post('/api/inspire/runplans/launch', (req, res) => {
      launches.push(req.body);
      res.json({ runs: (req.body.runs || []).map((r, i) => ({ session_id: i ? null : '9101', run_id: i ? null : 99, status: i ? 'waiting' : 'running' })) });
    });
  };
  return { launches, mount };
}

async function toRuns(dialog, ids) {
  for (const id of ids) {
    await next(dialog).click();
    const step = dialog.locator(`[data-wiz-step="${id === 'runs' ? 'runsPlan' : id}"]`);
    await step.waitFor({ timeout: 15000 });
    if (id === 'tree') await step.locator('[data-tree-totals]').waitFor({ timeout: 15000 });
    if (id === 'domains') await step.locator('[data-domain="Order"]').waitFor({ timeout: 15000 });
    await until(async () => !/Loading this step/.test(await step.innerText()), `${id} loaded`, 20000);
  }
}

test('REQ-577: the find path sorts the data into a plan and starts it through the run-plan launch (integration)', async () => {
  const m = mounts();
  const ui = await openUi('choose', EMPTY, '', { mount: m.mount });
  const { page, made } = ui;
  try {
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.getByPlaceholder(BUSINESS).fill('Example Co'); // REQ-606: the name is on Start, the find choice on Data
    await next(dialog).click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next(dialog).click();
    await dialog.locator('[data-wiz-kind="find"]').click();
    await toRuns(dialog, ['tree', 'links', 'filters', 'domains', 'runs']);
    assert.match(await dialog.locator('[data-runs-footer]').innerText(), /1 Runs now, 0 Waits/, 'the Runs step shows the plan (was: the review shows 3 runs)');
    await dialog.locator('[data-wiz-step="review"]').waitFor();
    await dialog.locator('[data-wiz-start]').click();
    await until(() => m.launches.length === 1, 'one run-plan launch', 20000);
    const body = m.launches[0];
    assert.equal(body.params['00_business_name'], 'Example Co');
    assert.deepEqual(body.runs.map((r) => r.plan.domain), ['Order'], 'the launched plan holds the domain of the tree result (was: plan.runs names equal the sorted plan)');
    assert.deepEqual(body.runs[0].plan.core_tables, IN_TABLES);
    assert.equal(body.params['15_operation'], 'Discover Use Cases');
    await until(async () => (await page.locator('output[aria-label="Launched"]').innerText()) === '9101:99', 'the Start page hears run 1');
    assert.equal(made.launches.length, 0, 'no direct POST /api/run: the plan route launches run 1');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('REQ-578 / REQ-579: the match path takes the use cases and data and starts a Match run through the run-plan launch (integration)', async () => {
  const m = mounts();
  const ui = await openUi('choose', EMPTY, '', { mount: m.mount });
  const { page, made } = ui;
  try {
    await page.locator('[data-start-new]').first().click();
    const first = page.getByRole('dialog', { name: WIZ_TITLE });
    await first.getByPlaceholder(BUSINESS).fill('Example Co');
    await next(first).click();
    await first.locator('[data-wiz-path="match"]').click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE_MATCH });
    await next(dialog).click();
    const usecases = dialog.locator('[data-wiz-step="usecases"]');
    await usecases.getByRole('textbox', { name: 'Your use cases' }).fill('Forecast weekly demand: Predict units per store and week\nReduce customer churn');
    await nextWhenReady(dialog, 'Your use cases');
    const data = dialog.locator('[data-wiz-step="data"]');
    await data.waitFor(); // wiz3: Match shows only the pick grid, no find|choose cards
    await data.getByRole('checkbox', { name: 'main', exact: true }).check({ timeout: 15000 }); // the pick grid needs a pick before Next
    await toRuns(dialog, ['tree', 'links', 'filters', 'domains', 'runs']);
    assert.match(await dialog.locator('[data-runs-footer]').innerText(), /2 of 2 use cases placed/, 'the Runs step places both use cases (was: the review shows 2 use cases)');
    await dialog.locator('[data-wiz-step="review"]').waitFor();
    await dialog.locator('[data-wiz-start]').click();
    await until(() => m.launches.length === 1, 'one run-plan launch', 20000);
    const body = m.launches[0];
    assert.deepEqual(body.runs[0].plan.user_use_cases.map((u) => [u.ref, u.text]), [['1', 'Forecast weekly demand'], ['2', 'Reduce customer churn']], 'the launched run carries the use cases (was: match/start use_cases input_no and name)');
    assert.match(String(body.runs[0].plan.core_tables[0]), /^main/, 'the data is the picked catalog (was: 01_uc_metadata starts with main)');
    assert.equal(body.params['15_operation'], 'Match Use Cases');
    await until(async () => (await page.locator('output[aria-label="Launched"]').innerText()) === '9101:99', 'the Start page hears the Match run');
    assert.equal(made.launches.length, 0, 'no direct POST /api/run: the plan route launches');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});
