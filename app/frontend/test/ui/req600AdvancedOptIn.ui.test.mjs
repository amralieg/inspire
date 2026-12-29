import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE, WIZ_TITLE_MATCH } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main', 'sales', 'sandbox'] };
const errors = (ui) => ui.pageErrors.filter((line) => !/status of 40[13]|status of 404/.test(line));
const HEADING = { start: 'Your business', path: 'What would you like to do?', data: 'Data: which data should go/inspire use?', tree: 'Classify: what should go/inspire leave out?', links: 'Links between your tables', filters: 'Filters: focus on part of your data',
  domains: 'Domains go/inspire proposes', review: 'Review and start', usecases: 'Your use cases' };
const TABLES = ['main.sales.orders', 'main.sales.invoices'];
const CLASSIFY = { partial: false, catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 2, children: [
  { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 2, children: TABLES.map((fqn) => ({ level: 'table', name: fqn.split('.')[2], fqn, in: true, reason: 'Business table', tables: 1 })) },
] }] };
const DOMAINS = { domains: [{ name: 'Orders', tables: TABLES.slice(0, 1), subdomains: [] }, { name: 'Billing', tables: TABLES.slice(1), subdomains: [] }] };

function mounts(domainsRoute = (_req, res) => res.json(DOMAINS), linksRoute = (_req, res) => res.json({ suggestions: [] })) {
  const launches = [];
  const mount = (app) => {
    app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 2 }, { name: 'sales', schemas: 1, tables: 5 }] }));
    app.post('/api/inspire/scope/classify', (_req, res) => res.json(CLASSIFY));
    app.post('/api/relationships', linksRoute);
    app.post('/api/inspire/domains/propose', domainsRoute);
    app.post('/api/inspire/usecases/assign', (req, res) => res.json({ use_cases: (req.body.use_cases || []).map((u) => ({ ref: u.ref, domain: 'Orders', tables: TABLES, reason: 'Uses orders' })) }));
    app.post('/api/inspire/runplans/launch', (req, res) => { launches.push(req.body); res.json({ runs: (req.body.runs || []).map((r, i) => ({ session_id: i ? null : '9101', run_id: i ? null : 99, status: i ? 'waiting' : 'running' })) }); });
  };
  return { launches, mount };
}

async function openWizard(path = 'discover', size = null, domainsRoute, linksRoute) {
  const m = mounts(domainsRoute, linksRoute);
  const ui = await openUi('choose', EMPTY, '', { mount: m.mount });
  if (size) await ui.page.setViewportSize(size);
  await ui.page.locator('[data-start-new]').first().click();
  const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  return { ui, dialog, m, path };
}
const stepper = async (dialog) => (await dialog.locator('ol[aria-label="Steps"] li').allInnerTexts()).map((t) => t.replace(/^\s*\d+\.\s*/, '').replace(/\s+/g, ' ').trim());
const heading = (dialog) => dialog.locator('[data-wiz-heading]');
const primary = (dialog) => dialog.getByRole('button', { name: /^(Next|Run all \d+ selected|Start matching)$/ });
const idOfHeading = async (dialog) => { const t = (await heading(dialog).first().innerText({ timeout: 8000 })).trim(); return Object.keys(HEADING).find((k) => HEADING[k] === t); };

async function walk(dialog, { path = 'discover', kind = 'find', until: stop = 'review', each = async () => {}, tick = true } = {}) {
  let seen = '';
  for (let i = 0; i < 9; i += 1) {
    await until(async () => (await idOfHeading(dialog)) !== seen && Boolean(await idOfHeading(dialog)), 'the next step shows', 15000);
    const id = await idOfHeading(dialog);
    seen = id;
    if (id === 'start' && tick) await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    if (id === 'path') await dialog.locator(`[data-wiz-path="${path}"]`).click();
    if (id === 'usecases') await dialog.getByRole('textbox', { name: 'Your use cases' }).fill('Forecast weekly demand: Predict units per store and week\nReduce customer churn');
    if (id === 'data') {
      // RC11K-K09-01 (7726d44f9): Find is the default Data choice and Match shows only the pick grid, so click a kind only when it is not already the pressed one.
      if (path !== 'match') { const k = dialog.locator(`[data-wiz-kind="${kind}"]`); if ((await k.getAttribute('aria-pressed', { timeout: 8000 })) !== 'true') await k.click({ timeout: 8000 }); }
      if (kind === 'choose' || path === 'match') await dialog.getByRole('checkbox', { name: 'main', exact: true }).check({ timeout: 15000 });
    }
    await each(id);
    if (id === stop) return id;
    await until(async () => !(await primary(dialog).isDisabled()), `Next is on at ${id}`, 20000);
    await primary(dialog).click();
  }
  throw new Error(`never reached ${stop}`);
}

test('REQ-600: goals, settings and advanced instructions are an opt-in under one collapsed Advanced group, not in the happy path', async () => {
  for (const kind of ['find', 'choose']) {
    const { ui, dialog } = await openWizard();
    try {
      const seen = [];
      await walk(dialog, { kind, each: async (id) => { if (id !== 'review') seen.push(await dialog.innerText()); } });
      for (const text of seen) assert.doesNotMatch(text, /instructions|priorit|goals/i, `${kind}: no goals or instructions before Review`);
      const review = dialog.locator('[data-wiz-step="review"]');
      await review.waitFor();
      assert.equal(await review.locator('details[data-wiz-advanced]').count(), 1, 'one Advanced group');
      const more = review.locator('details[data-wiz-advanced]');
      assert.equal(await more.evaluate((el) => el.open), false, 'collapsed');
      assert.doesNotMatch(await more.innerText(), /instruction|priorit/i, 'closed: nothing of the goals shows');
      await more.locator('summary').click();
      await more.getByRole('button', { name: 'Goals', exact: true }).waitFor();
      await until(async () => /instruction/i.test(await more.innerText()), 'goals tab shows instructions', 15000);
      assert.match(await more.innerText(), /priorit/i, 'goals tab reaches priorities');
      const goals = await more.innerText();
      await more.getByRole('button', { name: 'Settings', exact: true }).click();
      await until(async () => (await more.innerText()) !== goals, 'settings tab draws', 15000);
      assert.match(await more.innerText(), /AI Enhanced|Standard|Data Management|model|settings/i, 'settings tab has its options');
      assert.deepEqual(errors(ui), []);
    } finally { await ui.close(); }
  }
});
