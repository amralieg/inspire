// c43 wizchoose (REQ-600, REQ-606, REQ-648, REQ-649): the choose path with a SCHEMA ticked (as a person does) reaches Classify, Links, Domains and Review & start
// with the runs listed, More settings closed, Select all / Deselect all working, and the same step components as the find path.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main', 'sales'] };
const TABLES = ['main.sales.orders', 'main.sales.invoices'];
const CLASSIFY = { partial: false, catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', kind: 'business', in: true, reason: 'Business', tables: 2, children: [
  { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business', tables: 2, children: TABLES.map((fqn) => ({ level: 'table', name: fqn.split('.')[2], fqn, in: true, reason: 'Business', tables: 1 })) }] }] };
const DOMAINS = { domains: [{ name: 'Orders', tables: TABLES.slice(0, 1), subdomains: [] }, { name: 'Billing', tables: TABLES.slice(1), subdomains: [] }] };
const mount = (app) => {
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 2 }] }));
  app.get('/api/catalogs/:catalog/schemas', (req, res) => res.json({ schemas: [{ name: 'sales', full_name: `${req.params.catalog}.sales`, readable: true, inspire_readable: true }] }));
  app.post('/api/inspire/scope/classify', (_req, res) => res.json(CLASSIFY));
  app.post('/api/relationships', (_req, res) => res.json({ suggestions: [] }));
  app.post('/api/inspire/domains/propose', (_req, res) => res.json(DOMAINS));
};
const errors = (ui) => ui.pageErrors.filter((line) => !/status of 40[134]/.test(line));
const next = (dialog) => dialog.getByRole('button', { name: /^(Next|Run all \d+ selected|Start matching)$/ });
const stepIds = ['tree', 'links', 'filters', 'domains', 'review'];

// Walks Start, Path, Data (find, or choose with the schema main.sales ticked) and presses Next to Review & start; returns, per step, the sorted data-* attribute names inside it.
async function toReview(kind) {
  const ui = await openUi('choose', EMPTY, '', { mount });
  await ui.page.locator('[data-start-new]').first().click();
  const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
  await next(dialog).click();
  await dialog.locator('[data-wiz-path="discover"]').click();
  await next(dialog).click();
  const data = dialog.locator('[data-wiz-step="data"]');
  await data.waitFor();
  await data.locator(`[data-wiz-kind="${kind}"]`).click();
  if (kind === 'choose') {
    await data.getByRole('button', { name: 'Expand main' }).click({ timeout: 15000 });
    await data.getByRole('checkbox', { name: 'main.sales', exact: true }).check({ timeout: 15000 });
  }
  const shape = {};
  for (const id of stepIds) {
    await until(async () => !(await next(dialog).isDisabled()), `${kind}: Next on before ${id}`, 30000);
    await next(dialog).click();
    const step = dialog.locator(`[data-wiz-step="${id}"]`).first();
    await step.waitFor({ timeout: 20000 });
    if (id !== 'review') await until(async () => !(await next(dialog).isDisabled()) || id === 'filters', `${kind}: ${id} ready`, 30000);
    shape[id] = await step.evaluate((el) => [...new Set([el, ...el.querySelectorAll('*')].flatMap((n) => n.getAttributeNames().filter((a) => a.startsWith('data-') && !/^data-(testid|wiz-footer)/.test(a))))].sort());
  }
  return { ui, dialog, shape };
}

test('T-587-UI-07/08, T-606-06, T-648-01 on choose: a ticked schema reaches Review & start with its runs, closed More settings, Edit buttons and Select all', async () => {
  const { ui, dialog } = await toReview('choose');
  try {
    const review = dialog.locator('[data-wiz-step="review"]');
    await until(async () => (await review.locator('[data-run-row]').count()) === 2, 'the two runs are listed', 20000);
    assert.equal(await review.locator('details[data-wiz-advanced]').evaluate((el) => el.open), false, 'More settings closed');
    for (const card of ['Business', 'Data', 'Classify and links', 'Domains']) assert.equal(await review.getByRole('button', { name: `Edit ${card}` }).count(), 1, `Edit ${card}`);
    assert.equal(await review.locator('[data-run-row] input[type=checkbox]:checked').count(), 2, 'all runs ticked by default');
    assert.match((await next(dialog).innerText()).trim(), /^Run all 2 selected$/);
    assert.match(await review.locator('[data-runs-sequential]').innerText(), /one after another.*change your mind.*remove one, move it up, or push it later/);
    await review.getByRole('button', { name: 'Deselect all' }).click();
    assert.equal(await next(dialog).isDisabled(), true, 'no run, Start disabled');
    await review.getByRole('button', { name: 'Select all', exact: true }).click();
    assert.match((await next(dialog).innerText()).trim(), /^Run all 2 selected$/);
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('T-649-01: the choose and find paths render the same Classify, Links, Filters, Domains and Review components', async () => {
  const shapes = {};
  for (const kind of ['find', 'choose']) {
    const { ui, shape } = await toReview(kind);
    try { shapes[kind] = shape; } finally { await ui.close(); }
  }
  for (const id of stepIds) assert.deepEqual(shapes.choose[id], shapes.find[id], `${id}: same component on both paths`);
});
