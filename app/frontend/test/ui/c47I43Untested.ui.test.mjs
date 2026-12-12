// c47 i43 (INS-AMR-21 follow-up): tests for asks the coverage map listed with no automated test. Each test name starts with its REQ id.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, dataToResults, goToMeasureImpact, goToStep, idle, openUi, until } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';
import { openReader } from './reviewRows.mjs';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const VALUE = { use_cases: { 'N01-U01': { at_stake: [{ kind: 'money', unit: 'AED', amount: 2400 }], saved: [{ kind: 'money', unit: 'AED', amount: 900 }], measured: true } },
  run: { at_stake: [], saved: [], mvps_measured: 1 } };
const mountValue = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value', (_req, res) => res.json(VALUE));
};

test('REQ-024: a use case card shows its value at stake and its value saved, each as its own highlighted figure', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount: mountValue });
  const { page } = ui;
  try {
    const list = page.getByRole('region', { name: 'Use case list' });
    await list.locator('[data-use-case-row]').first().waitFor();
    const badge = (await openReader(page, list.locator('[data-use-case-row]').filter({ hasText: 'Predict churn' }))).locator('[data-value-badge]');
    await badge.waitFor({ timeout: 15000 });
    assert.equal((await badge.locator('[data-value-headline="at stake"]').innerText()).trim(), 'AED 2.4K');
    assert.equal((await badge.locator('[data-value-headline="saved"]').innerText()).trim(), 'AED 900');
    const size = (side) => badge.locator(`[data-value-headline="${side}"]`).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    assert.ok((await size('at stake')) > 16 && (await size('saved')) > 16, 'both figures are set larger than body text');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

const OWNER = ['owner', 'example.com'].join('@');
test('REQ-089: Measure impact is its own decision on Measure, one at a time, with its checkbox visible, and the Run step has no second Measure impact', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' } });
  const { page } = ui;
  try {
    await goToStep(page, 'Data');
    await dataToResults(page);
    await goToMeasureImpact(page);
    const impact = page.getByRole('group', { name: 'Measure impact' });
    const box = impact.getByRole('checkbox', { name: /^Hold back a share of records to measure impact\./ });
    const rect = await box.boundingBox();
    assert.ok(rect && rect.width > 0 && rect.height > 0, 'the hold-back checkbox is visible, not collapsed');
    assert.equal(await page.locator('[data-money-part][data-money-current], li[data-money-current]').count(), 1, 'one decision is open at a time');
    await goToStep(page, 'Run it');
    assert.equal(await page.getByRole('group', { name: 'Measure impact' }).count(), 0, 'Run it has no separate Measure impact');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

const STATE = { catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': ['orders'] } };
const APP = '11111111-2222-3333-4444-555555555555';
const GRANTS = [`GRANT USE CATALOG ON CATALOG \`main\` TO \`${APP}\``, `GRANT SELECT ON TABLE \`main\`.\`s\`.\`orders\` TO \`${APP}\``];
test('REQ-407: the Permission Required dialog keeps a Copy button that puts the GRANT SQL on the clipboard', async () => {
  const ui = await openUi('launch', { ...STATE, checkPermissions: [{ statements: GRANTS, principal: APP, why: 'The App reads main.s.orders.' }] });
  const { page } = ui;
  try {
    await page.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Acme');
    for (const t of ['main', 's', 'orders']) await page.locator(`button[title="${t}"]`).click();
    await idle(page);
    await until(async () => !(await page.getByRole('button', { name: 'Start run' }).isDisabled()), 'Start run opens');
    await page.getByRole('button', { name: 'Start run' }).click();
    await page.locator('[data-launch-run-unsaved]').click();
    const dialog = page.locator('[data-permission-dialog=""]');
    await dialog.waitFor({ timeout: 15000 });
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(page.url()).origin });
    await dialog.getByRole('button', { name: 'Copy', exact: true }).click();
    await until(async () => (await page.evaluate(() => navigator.clipboard.readText())) === GRANTS.map((s) => `${s};`).join('\n'), 'the GRANT SQL is copied');
  } finally {
    await ui.close();
  }
});

const t = (schema, name, inn, reason = 'Business table') => ({ level: 'table', name, fqn: `${schema}.${name}`, in: inn, reason, tables: 1 });
const TREE = { partial: false, catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 2, children: [
  { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 2, children: [t('main.sales', 'orders', true), t('main.sales', 'order_copy', false, 'Dev or test copy')] }] }] };
test('REQ-601: the Classify page lists the tables left Out, each can be brought back In, and each list has Select all and Deselect all', async () => {
  const ui = await openUi('wizStep', {}, '&step=tree', { mount: (app) => app.post('/api/inspire/scope/classify', (_req, res) => res.json(TREE)) });
  const step = ui.page.locator('[data-wiz-step="tree"]');
  try {
    await step.locator('[data-tree-totals]').waitFor({ timeout: 15000 });
    const out = step.locator('[data-tree-list="out"]');
    const copy = out.locator('[data-tree-item="main.sales.order_copy"]');
    await copy.waitFor({ timeout: 10000 });
    await out.getByRole('button', { name: 'Select all', exact: true }).waitFor();
    await out.getByRole('button', { name: 'Select all', exact: true }).click();
    await out.getByRole('button', { name: 'Deselect all', exact: true }).click();
    assert.equal(await out.getByRole('button', { name: 'Include selected', exact: true }).isDisabled(), true, 'Deselect all clears the selection');
    await out.getByRole('checkbox', { name: 'Select main.sales.order_copy', exact: true }).check();
    await out.getByRole('button', { name: 'Include selected', exact: true }).click();
    assert.equal(await out.locator('[data-tree-item="main.sales.order_copy"]').count(), 0, 'it left the Excluded list');
    assert.match((await step.locator('[data-tree-totals]').innerText()).trim(), /^2 in, 0 out/, 'it came back In');
  } finally {
    await ui.close();
  }
});
