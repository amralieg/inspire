// REQ-762 (c33_fail1, RC7W-W1a-09 / RC7W-W2-04): a start the launch refused stays on Review and shows the reason and the unreadable tables;
// it never closes the wizard into a Monitor that waits forever.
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

const REASON = `You cannot read 1 table of this scope, so the run did not start. Take them off your selection, or ask the owner of each to grant you SELECT:\n- ${IN_TABLES[0]} (owner: owner@example.com)`;

test('RC7W-W1a-09: a refused Discover start keeps the wizard on Review with the reason and the unreadable table (must-fail on the base)', async () => {
  const sent = [];
  const mount = (app) => {
    app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 2 }] }));
    app.post('/api/inspire/scope/classify', (_req, res) => res.json(CLASSIFY));
    app.post('/api/relationships', (_req, res) => res.json({ suggestions: [] }));
    app.post('/api/inspire/domains/propose', (_req, res) => res.json(DOMAINS));
    app.post('/api/inspire/runplans/launch', (req, res) => {
      sent.push(req.body);
      res.json({ session_id: '9101', runs: (req.body.runs || []).map((r) => ({ plan_id: r.plan.plan_id, status: 'failed', job_run_id: null, reason: REASON })) });
    });
  };
  const ui = await openUi('choose', EMPTY, '', { mount });
  const { page } = ui;
  try {
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    await next(dialog).click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next(dialog).click();
    await dialog.locator('[data-wiz-kind="find"]').click();
    await toRuns(dialog, ['tree', 'links', 'filters', 'domains', 'runs']);
    await dialog.locator('[data-wiz-step="review"]').waitFor();
    await dialog.locator('[data-wiz-start]').click();
    await until(() => sent.length === 1, 'one run-plan launch', 20000);
    const alert = dialog.locator('[data-wiz-error]');
    await alert.waitFor({ timeout: 15000 });
    const shown = await alert.innerText();
    assert.match(shown, /You cannot read 1 table of this scope/, 'the refusal reason is shown');
    assert.ok(shown.includes(IN_TABLES[0]), 'the unreadable table is named');
    assert.match(shown, /Take them off your selection, or ask the owner/, 'the next step is shown');
    assert.equal((await page.locator('output[aria-label="Launched"]').innerText()).trim(), '', 'the Start page never hears a launch that did not start');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('RC7W-W2-08: a launch where one run started and one failed reaches the Monitor with the failed run and its reason (must-fail on the base)', async () => {
  const sent = [];
  const mount = (app) => {
    app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 2 }] }));
    app.post('/api/inspire/scope/classify', (_req, res) => res.json(CLASSIFY));
    app.post('/api/relationships', (_req, res) => res.json({ suggestions: [] }));
    app.post('/api/inspire/domains/propose', (_req, res) => res.json({ domains: [{ name: 'Order', tables: IN_TABLES.slice(0, 1), subdomains: [] }, { name: 'Billing', tables: IN_TABLES.slice(1), subdomains: [] }] }));
    app.post('/api/inspire/runplans/launch', (req, res) => {
      sent.push(req.body);
      res.json({ session_id: '9101', runs: (req.body.runs || []).map((r, i) => (i === 0
        ? { plan_id: r.plan.plan_id, status: 'running', job_run_id: '77' }
        : { plan_id: r.plan.plan_id, status: 'failed', job_run_id: null, domain: r.plan.domain, reason: REASON })) });
    });
  };
  const ui = await openUi('choose', EMPTY, '', { mount });
  const { page } = ui;
  try {
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    await next(dialog).click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next(dialog).click();
    await dialog.locator('[data-wiz-kind="find"]').click();
    await toRuns(dialog, ['tree', 'links', 'filters', 'domains', 'runs']);
    await dialog.locator('[data-wiz-step="review"]').waitFor();
    await dialog.locator('[data-wiz-start]').click();
    await until(() => sent.length === 1, 'one run-plan launch', 20000);
    await until(async () => /9101:77/.test(await page.locator('output[aria-label="Launched"]').innerText()), 'the launch reaches the Monitor', 15000);
    assert.ok((sent[0].runs || []).length >= 2, 'the plan has at least two runs');
    const notes = await page.locator('output[aria-label="Launch notes"]').innerText();
    assert.match(notes, /did not start: You cannot read 1 table of this scope/, 'the failed run and its reason go to the Monitor');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});
