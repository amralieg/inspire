// C44 W15 (REQ-806 item 13, AX-1/AX-2): accessibility probes for start wizard steps Classify, Links, Filters and Domains, and every page of
// the Generate documents dialog. Reuses a11yAudit.mjs: names, labels, dialog semantics, Escape, Tab reach and contrast.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';
import { scan, problems, tabReach } from './a11yAudit.mjs';

test.after(closeBrowser);

// ---- start wizard: Classify, Links, Filters, Domains
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main', 'sales', 'sandbox'] };
const TABLES = ['main.sales.orders', 'main.sales.invoices'];
const CLASSIFY = { partial: false, catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 2, children: [
  { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 2, children: TABLES.map((fqn) => ({ level: 'table', name: fqn.split('.')[2], fqn, in: true, reason: 'Business table', tables: 1 })) },
] }] };
const DOMAINS = { domains: [{ name: 'Orders', tables: TABLES.slice(0, 1), subdomains: [] }, { name: 'Billing', tables: TABLES.slice(1), subdomains: [] }] };
const LINKS = { suggestions: [{ from: 'main.sales.orders', to: 'main.sales.invoices', from_column: 'id', to_column: 'order_id', confidence: 0.9, reason: 'Same key' }] };
const HEADING = { start: 'Your business', path: 'What would you like to do?', data: 'Data: which data should go/inspire use?', tree: 'Classify: what should go/inspire leave out?', links: 'Links between your tables',
  filters: 'Filters: focus on part of your data', domains: 'Domains go/inspire proposes' };
const mount = (app) => {
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 2 }, { name: 'sales', schemas: 1, tables: 5 }] }));
  app.post('/api/inspire/scope/classify', (_req, res) => res.json(CLASSIFY));
  app.post('/api/relationships', (_req, res) => res.json(LINKS));
  app.post('/api/inspire/domains/propose', (_req, res) => res.json(DOMAINS));
};
// Colour transitions (a button turning on) are still running a moment after the click; the scan reads settled colours.
const settle = (page) => page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
const primary = (dialog) => dialog.getByRole('button', { name: /^Next$/ });
const idOfHeading = async (dialog) => { const t = (await dialog.locator('[data-wiz-heading]').first().innerText({ timeout: 8000 })).trim(); return Object.keys(HEADING).find((k) => HEADING[k] === t); };

// Walks to `stop`, waits for its work to finish (Next on), and returns the dialog.
async function wizardAt(stop) {
  const ui = await openUi('choose', EMPTY, '', { mount });
  await ui.page.locator('[data-start-new]').first().click();
  const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  let seen = '';
  for (let i = 0; i < 9; i += 1) {
    await until(async () => { const id = await idOfHeading(dialog); return Boolean(id) && id !== seen; }, 'the next step shows', 15000);
    const id = await idOfHeading(dialog);
    seen = id;
    if (id === 'start') await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
    if (id === 'path') await dialog.locator('[data-wiz-path="discover"]').click();
    if (id === 'data') { const k = dialog.locator('[data-wiz-kind="find"]'); if ((await k.getAttribute('aria-pressed', { timeout: 8000 })) !== 'true') await k.click(); }
    await until(async () => !(await primary(dialog).isDisabled()), `Next is on at ${id}`, 20000);
    if (id === stop) return { ui, dialog };
    await primary(dialog).click();
  }
  throw new Error(`never reached ${stop}`);
}

for (const step of ['tree', 'links', 'filters', 'domains']) {
  test(`AX-1 start wizard ${step}: names, labels, dialog semantics, contrast`, async () => {
    const { ui, dialog } = await wizardAt(step);
    try {
      await dialog.locator(`[data-wiz-step="${step}"]`).waitFor();
      await settle(ui.page);
      assert.deepEqual(problems(await scan(ui.page)), []);
    } finally { await ui.close(); }
  });
  test(`AX-2 start wizard ${step}: Tab stays in the dialog and reaches every control`, async () => {
    const { ui, dialog } = await wizardAt(step);
    try {
      await dialog.locator(`[data-wiz-step="${step}"]`).waitFor();
      await dialog.evaluate((el) => el.setAttribute('data-ax-scope', ''));
      const r = await tabReach(ui.page, '[data-ax-scope]');
      assert.equal(r.escaped, false, 'focus never leaves the dialog');
      assert.deepEqual(r.missed, [], 'every tabbable control is reached');
    } finally { await ui.close(); }
  });
}

// ---- Generate documents dialog: every page, with every document type picked so every page exists
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mountReview = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
  app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
};
const REVIEW = { ...REVIEW_STATE, sessions: REVIEW_SESSIONS, results: REVIEW_RESULTS };

async function docsAt(layoutEach) {
  const ui = await openUi('results', REVIEW, '', { mount: mountReview });
  const { page } = ui;
  await page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();
  const boxes = page.getByRole('checkbox', { name: /^Select / });
  await boxes.nth(0).check();
  await boxes.nth(1).check(); // two use cases, so "Documents for" and the layout page show
  await page.locator('[data-value-bulk-bar]').getByRole('button', { name: /Generate docs/ }).click();
  const dialog = page.getByRole('dialog', { name: /Generate documents/ });
  await dialog.waitFor();
  if (layoutEach) await dialog.locator('[data-doc-scope="each"]').click(); // Word and the infographic are offered per use case only
  for (const kind of layoutEach ? ['docx', 'infographic'] : []) { const c = dialog.locator(`[data-doc-kind="${kind}"]`); if ((await c.getAttribute('aria-checked')) !== 'true') await c.click(); }
  await dialog.evaluate((el) => el.setAttribute('data-ax-scope', ''));
  return { ui, dialog };
}
const pageIds = (dialog) => dialog.locator('[data-docs-step]').evaluateAll((els) => els.map((e) => e.getAttribute('data-docs-step')));

test('AX-1 Generate documents: every page has names, labels, dialog semantics and contrast', async () => {
  const { ui, dialog } = await docsAt(true);
  try {
    const ids = await pageIds(dialog);
    assert.ok(ids.length >= 8, `all pages exist: ${ids}`);
    const bad = [];
    for (const id of ids) {
      await dialog.locator(`[data-docs-page="${id}"]`).waitFor();
      await settle(ui.page);
      bad.push(...problems(await scan(ui.page)).map((p) => `${id}: ${p}`));
      if (id !== 'review') await dialog.getByRole('button', { name: /^Next/ }).click();
    }
    assert.deepEqual(bad, []);
  } finally { await ui.close(); }
});

test('AX-2 Generate documents: on every page Tab stays in the dialog and reaches every control, and Escape closes it', async () => {
  const { ui, dialog } = await docsAt(true);
  try {
    const ids = await pageIds(dialog);
    const bad = [];
    for (const id of ids) {
      await dialog.locator(`[data-docs-page="${id}"]`).waitFor();
      const r = await tabReach(ui.page, '[data-ax-scope]');
      if (r.escaped) bad.push(`${id}: focus left the dialog`);
      if (r.missed.length) bad.push(`${id}: not reached ${r.missed.join(', ')}`);
      if (id !== 'review') await dialog.getByRole('button', { name: /^Next/ }).click();
    }
    assert.deepEqual(bad, []);
    await ui.page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached', timeout: 10000 });
  } finally { await ui.close(); }
});
