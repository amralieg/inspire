// c39 (REQ-585 items 8 and 9) acceptance, written by the c39 spec writer; the builder may not edit or weaken this file.
// 8: a catalog the person picks is kept. When its name looks dev (lib/devNames.js), the Data step warns
//    "<name> looks like a dev catalog; Inspire advises production data." and the catalog still goes out with the launch.
// 9: while a Let Inspire Decides launch is pending, the wizard polls GET /api/inspire/labels/progress?session_id=<the run's 14_session_id>
//    and shows "n of N tables". REQ-600/602: the launch is one launchPlan call; earlier steps poll with their own ids, the launch with its session id.
// Neutral fixture names only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { ROUTES, WIZ_TITLE } from '../../src/lib/startWizard.js';
import { PLAN } from './c33WizFixtures.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };
const errors = (ui) => ui.pageErrors.filter((line) => !/status of 40[13]/.test(line));
const next = (dialog) => dialog.getByRole('button', { name: /^(Next|Find suitable for me)$/ }); // the find-path Scope button carries its own name (RC5-APX-04)
const nextWhenReady = async (dialog, what) => {
  await until(async () => !(await next(dialog).isDisabled()), `${what} is ready`, 20000);
  await next(dialog).click();
};
const WARNING = (name) => `${name} looks like a dev catalog; go/inspire advises production data.`;

// REQ-600: the classifier and domains answers give the Runs step one run, so the walk from Data to Start is not blocked by an empty plan.
const TREE = { catalogs: [{ fqn: 'main', level: 'catalog', in: true, reason: '', children: [{ fqn: 'main.s', level: 'schema', in: true, reason: '', children: [{ fqn: 'main.s.orders', level: 'table', in: true, reason: '', comment: '', children: [] }, { fqn: 'main.s.items', level: 'table', in: true, reason: '', comment: '', children: [] }] }] }] };
const withPlan = (fn) => (app) => {
  fn(app);
  app.post('/api/inspire/scope/classify', (_req, res) => res.json(TREE));
  app.post('/api/relationships', (_req, res) => res.json({ suggestions: [] }));
  app.post('/api/inspire/domains/propose', (_req, res) => res.json({ domains: [{ name: 'Sales', tables: ['main.s.orders', 'main.s.items'], subdomains: [] }] }));
};
const init = (page) => page.addInitScript(() => {
  window.__launchCalls = [];
  window.__INSPIRE_RUN_PLAN_CLIENT__ = { launchPlan: async (runs, options) => { window.__launchCalls.push({ runs, options }); return { runs: [{ session_id: '7', run_id: '99' }] }; } };
});

async function openWizard(state, mount, extra = {}) {
  const ui = await openUi('choose', state, '', { mount: withPlan(mount), ...extra });
  await ui.page.locator('[data-start-new]').first().click();
  const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  await dialog.getByPlaceholder(BUSINESS).fill('Example Co'); // REQ-606: the name sits on Start
  await nextWhenReady(dialog, 'Start');
  await dialog.locator('[data-wiz-path="discover"]').click();
  await nextWhenReady(dialog, 'Start');
  await dialog.locator('[data-wiz-kind="choose"]').click(); // REQ-606: the find|choose choice is on the Data step
  return { ui, dialog };
}
const toReview = async (dialog) => { // REQ-606: Data, then Classify, Links, Domains, Review & start (the runs list is on Review)
  await nextWhenReady(dialog, 'Data');
  for (const id of ['tree', 'links', 'filters', 'domains'] /* REQ-642: Filters sits after Links */) {
    const step = dialog.locator(`[data-wiz-step="${id}"]`);
    await step.waitFor({ timeout: 15000 });
    await until(async () => !/Loading this step/.test(await step.innerText()), `${id} loaded`, 20000);
    await nextWhenReady(dialog, id);
  }
  await dialog.locator('[data-wiz-step="review"]').waitFor();
};

test('REQ-585 8: choose myself, a picked dev-looking catalog shows the warning and is kept in the launch (must-fail on the base)', async () => {
  const { ui, dialog } = await openWizard({ ...EMPTY, catalogs: ['main', 'dev_sales'] }, (app) => { app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 3 }, { name: 'dev_sales', schemas: 1, tables: 2 }] })); }, { init });
  const classifyBodies = [];
  ui.page.on('request', (r) => { if (/scope\/classify/.test(r.url())) classifyBodies.push(r.postData() || ''); });
  try {
    const data = dialog.locator('[data-wiz-step="data"]');
    await data.getByRole('checkbox', { name: 'main', exact: true }).check();
    await until(async () => !(await next(dialog).isDisabled()), 'a catalog is picked', 15000);
    assert.equal(await dialog.locator('[data-wiz-selection-warning]').count(), 0, 'a production name shows no warning (must-keep)'); // REQ-606 T-606-12: the dev pill sits on the row, the one-line warning in the selection bar
    await data.getByRole('checkbox', { name: 'dev_sales', exact: true }).check();
    const warning = dialog.locator('[data-wiz-selection-warning]');
    await until(async () => (await warning.count()) > 0, 'the dev warning shows', 10000);
    assert.match(await warning.first().innerText(), new RegExp(WARNING('dev_sales').replace(/[.;]/g, '\\$&')));
    await toReview(dialog);
    await dialog.locator('[data-wiz-start]').click();
    await until(async () => (await ui.page.evaluate(() => window.__launchCalls.length)) === 1, 'one run was sent', 20000);
    const scope = classifyBodies.join(' '); // REQ-600: the picked catalogs are the scope the classifier is asked about, before the launch
    assert.match(scope, /dev_sales/, `the dev-looking catalog is kept, not dropped: ${scope}`);
    assert.match(scope, /\bmain\b/);
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('REQ-585 8 / REQ-583: Find suitable data, a ticked demo-looking catalog shows the warning and still goes to the scope classify (must-fail on the base)', async () => {
  const classifies = [];
  const mount = (app) => {
    app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 3 }, { name: 'demo_retail', schemas: 1, tables: 2 }, { name: 'other', schemas: 1, tables: 1 }] }));
    app.post('/api/inspire/scope/classify', (req, res) => { classifies.push(req.body); res.json({ partial: false, catalogs: [] }); });
  };
  const ui = await openUi('choose', { ...EMPTY, catalogs: ['main', 'demo_retail', 'other'] }, '', { mount });
  try {
    await ui.page.locator('[data-start-new]').first().click();
    const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    await nextWhenReady(dialog, 'Start');
    await dialog.locator('[data-wiz-path="discover"]').click();
    await nextWhenReady(dialog, 'Start');
    await dialog.locator('[data-wiz-kind="find"][aria-pressed="true"]').waitFor(); // RC11K-K09-01 (7726d44f9): Find is already the pressed default
    const scope = dialog.locator('[data-wiz-step="data"]'); // REQ-606: the find scope is inside the Data step
    await scope.getByRole('radio', { name: /Choose catalogs/ }).click(); // docs#11
    const box = (name) => scope.getByRole('checkbox', { name, exact: true });
    await box('main').waitFor({ timeout: 10000 });
    // leave only main ticked: no dev-looking name is in scope, so no warning (must-keep)
    await box('main').check(); // RC7W-W1a-02: Choose catalogs starts with none ticked, so tick main first
    await box('demo_retail').uncheck();
    await box('other').uncheck();
    assert.equal(await dialog.locator('[data-wiz-dev-warning]').count(), 0, 'a production name shows no warning (must-keep)');
    await box('demo_retail').check();
    const warning = dialog.locator('[data-wiz-dev-warning]');
    await until(async () => (await warning.count()) > 0, 'the dev warning shows', 10000);
    assert.ok((await warning.first().innerText()).includes(WARNING('demo_retail')));
    await nextWhenReady(dialog, 'Scope');
    await until(() => classifies.length >= 1, 'the scope classify was asked', 15000);
    assert.deepEqual([...classifies[0].catalogs].sort(), ['demo_retail', 'main'], 'the ticked demo catalog is kept');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('REQ-585 9: while a Let go/inspire Decides launch labels the tables, the wizard shows "n of N tables" (must-fail on the base)', async () => {
  const runs = [];
  const polls = [];
  let release;
  const held = new Promise((resolve) => { release = resolve; });
  const mount = (app) => {
    app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 3 }] }));
    app.get('/api/inspire/labels/progress', (req, res) => { polls.push(String(req.query.session_id || '')); res.json({ session_id: req.query.session_id, done: 3, total: 7, state: 'labelling' }); });
    app.post('/api/inspire/runplans/launch', async (req, res) => { runs.push(req.body); await held; res.json({ session_id: '9101', runs: [{ session_id: '9101', run_id: 99, status: 'running' }] }); });
  };
  const { ui, dialog } = await openWizard(EMPTY, mount);
  try {
    const data = dialog.locator('[data-wiz-step="data"]');
    await data.getByRole('checkbox', { name: 'main', exact: true }).check();
    await toReview(dialog);
    const before = polls.length; // REQ-602: earlier steps poll with their own ids; only the polls after Start belong to the launch
    await dialog.locator('[data-wiz-start]').click();
    await until(() => runs.length === 1, 'the launch is pending', 20000);
    const sid = String(runs[0].runs[0].plan.session_id);
    assert.ok(sid && sid !== 'pending', `the wizard names the session before the launch: ${sid}`);
    await until(async () => /\b3 of 7 tables\b/.test(await dialog.innerText()), 'the wizard shows 3 of 7 tables', 15000);
    const mine = polls.slice(before);
    assert.ok(mine.length > 0 && mine.every((id) => id === sid), `polled with the launch's session id: ${mine}`);
    release();
    await until(async () => (await ui.page.locator('output[aria-label="Launched"]').innerText()).endsWith(':99'), 'the Start page hears the launch', 15000);
    assert.deepEqual(errors(ui), []);
  } finally { release(); await ui.close(); }
});

// RC6-WIZ-03: Start Selected Runs Now on the find path shows "n of N tables" while the run plan launches (the launch labels the tables first).
const CLASSIFY = { partial: false, catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 2, children: [
  { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 2, children: [
    { level: 'table', name: 'orders', fqn: 'main.sales.orders', in: true, reason: 'Business table', tables: 1 },
    { level: 'table', name: 'invoices', fqn: 'main.sales.invoices', in: true, reason: 'Business table', tables: 1 },
  ] },
] }] };
const IN_TABLES = ['main.sales.orders', 'main.sales.invoices'];
const IN_TABLES_F = ['main.sales.orders', 'main.sales.invoices'];
test('RC6-WIZ-03: the find path launch asks for the labelling progress of the session it sends and shows "n of N tables" (must-fail on the base)', async () => {
  const launches = [];
  const polls = [];
  let release;
  const held = new Promise((resolve) => { release = resolve; });
  const mount = (app) => {
    app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 2 }] }));
    app.post('/api/inspire/scope/classify', (_req, res) => res.json(CLASSIFY));
    app.post('/api/relationships', (_req, res) => res.json({ suggestions: [] }));
    app.post('/api/inspire/domains/propose', (_req, res) => res.json({ domains: [{ name: 'Order', tables: IN_TABLES_F, subdomains: [] }] }));
    app.get('/api/inspire/labels/progress', (req, res) => { polls.push(String(req.query.session_id || '')); res.json({ session_id: req.query.session_id, done: 3, total: 7, state: 'labelling' }); });
    app.post('/api/inspire/runplans/launch', async (req, res) => { launches.push(req.body); await held; res.json({ session_id: '9101', runs: [{ session_id: '9101', run_id: 99, status: 'running' }] }); });
  };
  const ui = await openUi('choose', EMPTY, '', { mount });
  try {
    await ui.page.locator('[data-start-new]').first().click();
    const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    await nextWhenReady(dialog, 'Start');
    await dialog.locator('[data-wiz-path="discover"]').click();
    await nextWhenReady(dialog, 'Start');
    await dialog.locator('[data-wiz-kind="find"][aria-pressed="true"]').waitFor(); // RC11K-K09-01 (7726d44f9): Find is already the pressed default
    for (const id of ['tree', 'links', 'filters', 'domains'] /* REQ-642: Filters sits after Links */) {
      await nextWhenReady(dialog, 'the previous step');
      const step = dialog.locator(`[data-wiz-step="${id}"]`);
      await step.waitFor({ timeout: 15000 });
      if (id === 'tree') await step.locator('[data-tree-totals]').waitFor({ timeout: 15000 });
      if (id === 'domains') await step.locator('[data-domain="Order"]').waitFor({ timeout: 15000 });
      await until(async () => !/Loading this step/.test(await step.innerText()), `${id} loaded`, 20000);
    }
    await nextWhenReady(dialog, 'Domains');
    await dialog.locator('[data-wiz-step="review"]').waitFor();
    const before = polls.length; // REQ-602: earlier steps poll with their own ids; only the polls after Start belong to the launch
    await dialog.locator('[data-wiz-start]').click();
    await until(() => launches.length === 1, 'the launch is pending', 20000);
    const sent = new Set(launches[0].runs.map((r) => r.plan.session_id));
    assert.equal(sent.size, 1, 'every run of the launch carries one session id');
    const [sid] = [...sent];
    assert.ok(sid && sid !== 'pending', `the wizard names the session before the launch: ${sid}`);
    await until(async () => /\b3 of 7 tables\b/.test(await dialog.innerText()), 'the wizard shows 3 of 7 tables', 15000);
    const mine = polls.slice(before);
    assert.ok(mine.length > 0 && mine.every((id) => id === sid), `polled with the launch's session id: ${mine}`);
    release();
  } finally { release(); await ui.close(); }
});
