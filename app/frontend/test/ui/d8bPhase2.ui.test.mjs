// d8b (REQ-587 phase 2 integration): b = Match calls assignUseCases before the Runs step and no W4-W7 step is a placeholder,
// e = one classify request per scope and draft.tables derived from the tree's result, f = PRODUCTION_CATALOG_ADVICE on the W3 Advanced picker.
// Written before the code; never edited after the test commit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE, PRODUCTION_CATALOG_ADVICE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main', 'sales'] };
const tbl = (name, inn = true, extra = {}) => ({ level: 'table', name, fqn: `main.sales.${name}`, in: inn, reason: inn ? 'Business table' : 'Dev or test copy', tables: 1, ...extra });
const RESULT = { partial: false, catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 3, children: [
  { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 3, children: [tbl('orders'), tbl('invoices'), tbl('order_copy', false)] },
] }] };
const IN_TABLES = ['main.sales.orders', 'main.sales.invoices'];
const seen = { classify: [], propose: [], assign: [] };
const mount = (app) => {
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 3 }, { name: 'sales', schemas: 1, tables: 1 }] }));
  app.post('/api/inspire/scope/classify', (req, res) => { seen.classify.push(req.body); res.json(RESULT); });
  app.post('/api/relationships', (_req, res) => res.json({ suggestions: [] }));
  app.post('/api/inspire/domains/propose', (req, res) => {
    seen.propose.push(req.body);
    res.json({ domains: [{ name: 'Order', tables: IN_TABLES, subdomains: [{ name: 'Order Capture', tables: IN_TABLES.slice(0, 1) }, { name: 'Order Billing', tables: IN_TABLES.slice(1) }] }] });
  });
  app.post('/api/inspire/usecases/assign', (req, res) => {
    seen.assign.push(req.body);
    res.json({ use_cases: req.body.use_cases.slice(0, 2).map((u) => ({ ref: u.ref, domain: 'Order', tables: IN_TABLES, reason: 'Uses orders' })) });
  });
};
const init = (page) => page.addInitScript(() => {
  window.__INSPIRE_RUN_PLAN_CLIENT__ = { launchPlan: async () => ({ runs: [{ session_id: '7', run_id: '99' }] }) };
});
const errors = (ui) => ui.pageErrors.filter((line) => !/status of 40[134]/.test(line));
const next = (dialog) => dialog.getByRole('button', { name: 'Next', exact: true });
const back = (dialog) => dialog.getByRole('button', { name: 'Back', exact: true });
async function openWizard() {
  for (const k of Object.keys(seen)) seen[k].length = 0;
  const ui = await openUi('choose', EMPTY, '', { mount, init });
  await ui.page.locator('[data-start-new]').first().click();
  const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  return { ui, dialog };
}
async function toScope(dialog, path) {
  await dialog.locator(`[data-wiz-path="${path}"]`).click();
  await next(dialog).click();
  if (path === 'discover') {
    await dialog.locator('[data-wiz-kind="find"]').click();
    await next(dialog).click();
    await dialog.locator('[data-wiz-step="scope"]').getByPlaceholder(BUSINESS).fill('Example Co');
  } else {
    const step = dialog.locator('[data-wiz-step="usecases"]');
    await step.waitFor();
    await step.getByPlaceholder(BUSINESS).fill('Example Co');
    await step.locator('textarea').fill('Cut late deliveries: shorten last mile\nSpot duplicate invoices: flag repeats\nPredict churn: find who will leave');
    await until(async () => /3 use cases read/.test(await step.innerText()), '3 use cases read');
    await next(dialog).click();
  }
  await dialog.locator('[data-wiz-step="scope"]').waitFor();
}
// the shell's step id is runs; RunsPlanStep marks its section runsPlan
const stepNamed = (dialog, id) => dialog.locator(`[data-wiz-step="${id === 'runs' ? 'runsPlan' : id}"]`);

test('d8b-b: Match calls assignUseCases before Runs, the footer counts placed use cases, no W4-W7 step is a placeholder', async () => {
  const { ui, dialog } = await openWizard();
  try {
    await toScope(dialog, 'match');
    for (const id of ['tree', 'links', 'domains', 'runs']) {
      await next(dialog).click();
      const step = stepNamed(dialog, id);
      await step.waitFor();
      if (id === 'tree') await step.locator('[data-tree-totals]').waitFor({ timeout: 15000 });
      if (id === 'domains') await step.locator('[data-domain="Order"]').waitFor({ timeout: 15000 });
      await until(async () => !/Loading this step/.test(await step.innerText()), `${id} loaded`);
      assert.equal(await step.getByText('coming in this build').count(), 0, `${id} is not a placeholder`);
    }
    await until(() => seen.assign.length === 1, 'assign was called once');
    assert.deepEqual(seen.assign[0].use_cases.map((u) => u.ref), ['1', '2', '3']);
    assert.match(seen.assign[0].use_cases[0].text, /Cut late deliveries/);
    assert.deepEqual(seen.assign[0].domains.map((d) => d.name), ['Order']);
    await until(async () => /2 of 3 use cases placed/.test(await dialog.locator('[data-runs-footer]').innerText()), 'the footer reads "2 of 3 use cases placed"');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('d8b-e: one classify request per scope across tree -> domains -> Back -> domains; domains get the tables of the tree result', async () => {
  const { ui, dialog } = await openWizard();
  try {
    await toScope(dialog, 'discover');
    await next(dialog).click();
    await stepNamed(dialog, 'tree').locator('[data-tree-totals]').waitFor({ timeout: 15000 });
    await next(dialog).click();
    await stepNamed(dialog, 'links').waitFor();
    await next(dialog).click();
    await stepNamed(dialog, 'domains').locator('[data-domain="Order"]').waitFor({ timeout: 15000 });
    assert.equal(seen.classify.length, 1, `one classify request at the first domains step, got ${seen.classify.length}`);
    await back(dialog).click();
    await back(dialog).click();
    await stepNamed(dialog, 'tree').waitFor();
    await next(dialog).click();
    await next(dialog).click();
    await stepNamed(dialog, 'domains').locator('[data-domain="Order"]').waitFor({ timeout: 15000 });
    assert.ok(seen.propose.length >= 1, 'domains were proposed');
    for (const body of seen.propose) assert.deepEqual(body.tables.map((t) => t.name).sort(), [...IN_TABLES].sort(), 'the tables are those the tree leaves in');
    assert.equal(seen.classify.length, 1, `one classify request for one scope, got ${seen.classify.length}`);
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('d8b-f: the W3 Advanced catalog picker shows the production-catalog advice on both paths', async () => {
  for (const path of ['discover', 'match']) {
    const { ui, dialog } = await openWizard();
    try {
      await toScope(dialog, path);
      const scope = stepNamed(dialog, 'scope');
      await scope.locator('details[data-wiz-scope-advanced] summary').click();
      await scope.locator('[data-wiz-scope-catalog]').first().waitFor();
      assert.ok((await scope.innerText()).includes(PRODUCTION_CATALOG_ADVICE), `${path}: the advice shows in the picker`);
    } finally { await ui.close(); }
  }
});
