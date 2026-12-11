// REQ-805 (c60 ft07a): the person ticks 1, 2, ... runs in the wizard, and the final button says "Run all x selected" with x the number ticked.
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
const next = (dialog) => dialog.getByRole('button', { name: /^(Next|Run all \d+ selected|Start matching)$/ });

test('REQ-805: the final wizard button says "Run all x selected", x the ticked runs, and follows every tick and untick', async () => {
  const ui = await openUi('choose', EMPTY, '', { mount });
  try {
    await ui.page.locator('[data-start-new]').first().click();
    const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    await next(dialog).click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next(dialog).click();
    const data = dialog.locator('[data-wiz-step="data"]');
    await data.waitFor();
    await data.locator('[data-wiz-kind="choose"]').click();
    await data.getByRole('button', { name: 'Expand main' }).click({ timeout: 15000 });
    await data.getByRole('checkbox', { name: 'main.sales', exact: true }).check({ timeout: 15000 });
    for (const id of ['tree', 'links', 'filters', 'domains', 'review']) {
      await until(async () => !(await next(dialog).isDisabled()), `Next on before ${id}`, 30000);
      await next(dialog).click();
      await dialog.locator(`[data-wiz-step="${id}"]`).first().waitFor({ timeout: 20000 });
      if (id !== 'review') await until(async () => !(await next(dialog).isDisabled()) || id === 'filters', `${id} ready`, 30000);
    }
    const review = dialog.locator('[data-wiz-step="review"]');
    await until(async () => (await review.locator('[data-run-row]').count()) === 2, 'two runs listed', 20000);
    const boxes = review.locator('[data-run-row] input[type=checkbox]');
    const label = async () => (await next(dialog).innerText()).trim();
    assert.equal(await label(), 'Run all 2 selected');
    await boxes.nth(0).uncheck();
    assert.equal(await label(), 'Run all 1 selected');
    await boxes.nth(0).check();
    assert.equal(await label(), 'Run all 2 selected');
    await boxes.nth(1).uncheck();
    assert.equal(await label(), 'Run all 1 selected');
  } finally { await ui.close(); }
});
