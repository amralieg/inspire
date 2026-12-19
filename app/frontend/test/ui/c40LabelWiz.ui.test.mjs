// C38-C02r1r1r1-02: the label typed in the wizard Filters step (Name the use cases for) reaches the run-plan launch params.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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

test('C38-02: the label typed on the Filters step is sent in the launch params (17_table_scope use_case_label)', async () => {
  const m = mounts();
  const ui = await openUi('choose', EMPTY, '', { mount: m.mount });
  const { page } = ui;
  try {
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    await next(dialog).click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next(dialog).click();
    await dialog.locator('[data-wiz-kind="find"]').click();
    await toRuns(dialog, ['tree', 'links', 'filters']);
    await dialog.getByRole('button', { name: /Name the use cases for/ }).click();
    await dialog.getByRole('textbox', { name: 'Use case label', exact: true }).fill('Walk c38 retail bank');
    await toRuns(dialog, ['domains', 'runs']);
    await dialog.locator('[data-wiz-step="review"]').waitFor();
    await dialog.locator('[data-wiz-start]').click();
    await until(() => m.launches.length === 1, 'one run-plan launch', 20000);
    assert.equal(JSON.parse(m.launches[0].params['17_table_scope']).use_case_label, 'Walk c38 retail bank');
  } finally { await ui.close(); }
});

// REQ-171: a categorical row filter set on the wizard Filters step reaches the run's Table Scope (17_table_scope), so the Excel and the
// use case page can list it. Before: the plan launch sent the label only and the filter was dropped.
const COL = (name, type, n) => ({ column_name: name, data_type: type, ordinal_position: n });
const FILTER_STATE = {
  ...EMPTY,
  columnsByTable: { 'main.sales.orders': [COL('order_id', 'BIGINT', 1), COL('region', 'STRING', 2)], 'main.sales.invoices': [COL('invoice_id', 'BIGINT', 1), COL('amount', 'DECIMAL(12,2)', 2)] },
  groupCounts: [{ region: 'North', records: 7 }, { region: 'South', records: 5 }],
  groupCountsByColumn: { region: [{ region: 'North', records: 7 }, { region: 'South', records: 5 }] },
  readinessRows: [{ row_count: '12' }],
};

test('REQ-171: a row filter added on the wizard Filters step is in the launch params 17_table_scope with the label', async () => {
  const m = mounts();
  const ui = await openUi('choose', FILTER_STATE, '', { mount: m.mount });
  const { page } = ui;
  try {
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    await next(dialog).click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next(dialog).click();
    await dialog.locator('[data-wiz-kind="find"]').click();
    await toRuns(dialog, ['tree', 'links', 'filters']);
    for (const name of [/^Focus on part of your data/, /^Name the use cases for/]) {
      const b = dialog.getByRole('button', { name }).first();
      if ((await b.getAttribute('aria-expanded')) === 'false') await b.click();
    }
    await dialog.getByRole('radio', { name: /^Set filters by hand/ }).click();
    await dialog.getByLabel('Search column names', { exact: true }).fill('region');
    await dialog.getByRole('button', { name: /^Row filter on region/ }).first().click();
    await dialog.getByLabel(/^Operator for /).first().selectOption({ label: 'is not' });
    await dialog.getByLabel(/^Value for /).first().fill('Nowhere');
    await dialog.getByRole('button', { name: 'Add value', exact: true }).click();
    await dialog.getByRole('button', { name: 'Add filter', exact: true }).click();
    await until(async () => /Your filters \(1\)/.test(await dialog.innerText()), 'the filter is listed', 20000);
    await dialog.getByRole('textbox', { name: 'Use case label', exact: true }).fill('q171c');
    await toRuns(dialog, ['domains', 'runs']);
    await dialog.locator('[data-wiz-step="review"]').waitFor();
    await dialog.locator('[data-wiz-start]').click();
    await until(() => m.launches.length === 1, 'one run-plan launch', 20000);
    const scope = JSON.parse(m.launches[0].params['17_table_scope']);
    assert.equal(scope.use_case_label, 'q171c');
    const rows = Object.entries(scope).filter(([k]) => k !== 'use_case_label').flatMap(([, v]) => v.rows);
    assert.ok(rows.some((r) => r.column === 'region' && r.op === '!=' && r.values.join() === 'Nowhere'), `the launch carries the region filter: ${JSON.stringify(scope)}`);
  } finally { await ui.close(); }
});

// REQ-171 regression (Maximum update depth in the wizard): scopePicks feeds wizTableScope, which the wizOnState effect reports to the wizard; the wizard
// rebuilds its `wiz` object every render, so scopePicks must never be keyed on `wiz` itself, only on a boolean.
test('REQ-171 scopePicks is not memoized on the per-render wiz object', () => {
  const src = readFileSync(new URL('../../src/pages/LaunchPage.jsx', import.meta.url), 'utf8');
  const line = src.split('\n').find((l) => l.includes('const scopePicks = useMemo('));
  assert.ok(line, 'scopePicks is defined');
  assert.doesNotMatch(line, /\[[^\]]*\bwiz\b[^\]]*\]\);/, `scopePicks deps must not hold wiz: ${line.trim().slice(-80)}`);
});
