// c33 lane A acceptance (REQ-577, REQ-578, REQ-579): the wizard steps. Discover path: Business, Data (find or choose, with the
// production-catalog advice), Plan only on the find path, Goals, Settings without Operation, Review and start. Match path: Your use cases,
// Data, Review and start (REQ-579: no Match result screen in the wizard). The lane B and C steps are base stubs that report ready.
// Written by the c33 planner; the lane A builder may not edit this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { KIND_TEXT, PRODUCTION_CATALOG_ADVICE, ROUTES, TABLE_ELECTION_BY_PLAN, WIZ_TITLE, WIZ_TITLE_MATCH } from '../../src/lib/startWizard.js';
import { PLAN } from './c33WizFixtures.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };
const errors = (ui) => ui.pageErrors.filter((line) => !/status of 40[13]/.test(line));
const pillsOf = async (dialog) => (await dialog.locator('ol[aria-label="Steps"] li').allInnerTexts()).map((t) => t.replace(/^\s*\d+\.\s*/, '').replace(/\s+/g, ' ').trim());
const current = (dialog) => dialog.locator('ol[aria-label="Steps"] [aria-current="step"]').innerText();
const next = (dialog) => dialog.getByRole('button', { name: /^(Next|Find suitable for me)$/ }); // REQ-606: Next on every step (the find choice may still name it)

const CLASSIFY = { partial: false, catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 1, children: [
  { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 1, children: [{ level: 'table', name: 'orders', fqn: 'main.sales.orders', in: true, reason: 'Business table', tables: 1 }, { level: 'table', name: 'items', fqn: 'main.sales.items', in: true, reason: 'Business table', tables: 1 }] },
] }] };
const DOMAINS = { domains: [{ name: 'Order', tables: ['main.sales.orders', 'main.sales.items'], subdomains: [{ name: 'Order Capture', tables: ['main.sales.orders', 'main.sales.items'] }] }] };

// The lane B and C steps are stubs on the base and real after the merge; these tests drive both (a real step's controls are used when present).
const planMount = (app) => {
  app.post(ROUTES.planSort, (_req, res) => res.json(PLAN));
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 10, tables: 100 }] }));
  // REQ-587: the real W4 (Classify) and W6 (Domains) steps call these two routes; the shapes are those of the d2ClassifyTreeStep and d4Domains mounts.
  app.post('/api/inspire/scope/classify', (_req, res) => res.json(CLASSIFY));
  app.post('/api/inspire/domains/propose', (_req, res) => res.json(DOMAINS));
  // the Match path assigns its use cases before the Runs step (d8b mount shape)
  app.post('/api/inspire/usecases/assign', (req, res) => res.json({ use_cases: (req.body.use_cases || []).map((u) => ({ ref: u.ref, domain: 'Order', tables: ['main.sales.orders', 'main.sales.items'], reason: 'Uses orders' })) }));
};
// REQ-600: both data choices launch through launchPlan; the page reads a double that records the call.
const init = (page) => page.addInitScript(() => {
  window.__launchCalls = [];
  window.__INSPIRE_RUN_PLAN_CLIENT__ = { launchPlan: async (runs, options) => { window.__launchCalls.push({ runs, options }); return { runs: [{ session_id: '7', run_id: '99' }] }; } };
});
const PILLS = ['Start', 'Path', 'Data', 'Classify', 'Links', 'Filters', 'Domains', 'Review & start']; // REQ-606: seven steps on both data choices, no Which data? / Scope / Runs / Advanced
const MATCH_PILLS = ['Start', 'Path', 'Your use cases', 'Data', 'Classify', 'Links', 'Filters', 'Domains', 'Review & start'];
async function openWizard(state = EMPTY) {
  const ui = await openUi('choose', state, '', { mount: planMount, init });
  await ui.page.locator('[data-start-new]').first().click();
  const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  return { ui, dialog };
}

// REQ-606: Start holds the path and the business name; Next lands on Data, where find|choose is the segmented choice.
async function toData(dialog, kind = 'choose') {
  await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
  await until(async () => !(await next(dialog).isDisabled()), 'Next is on once Start has a business name', 10000);
  await next(dialog).click();
  await dialog.locator('[data-wiz-path="discover"]').click();
  await until(async () => !(await next(dialog).isDisabled()), 'Next is on once a path is picked', 10000);
  await next(dialog).click();
  await dialog.locator('[data-wiz-step="data"]').waitFor({ timeout: 10000 });
  await dialog.locator(`[data-wiz-kind="${kind}"]`).click();
}

test('REQ-577 3-4: Discover shows the seven steps on both data choices; Start needs a name and keeps it, Data needs a pick (REQ-606; was Which data?/Scope/Runs/Advanced and a side card)', async () => {
  const { ui, dialog } = await openWizard();
  try {
    assert.deepEqual(await pillsOf(dialog), PILLS);
    const startStep = dialog.locator('[data-wiz-step="start"]'); // REQ-606: the business name and the saved profile sit on Start only
    await startStep.getByRole('textbox', { name: /Business Name/ }).waitFor();
    assert.ok(await startStep.getByText('Load a saved profile').count() > 0, 'a saved profile can be loaded here');
    assert.equal(await next(dialog).isDisabled(), true, 'Next waits for a business name');
    await startStep.getByPlaceholder(BUSINESS).fill('Example Co');
    await until(async () => !(await next(dialog).isDisabled()), 'Next is on once Start has a name', 10000);
    await next(dialog).click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await until(async () => !(await next(dialog).isDisabled()), 'Next is on once a path is picked', 10000);
    await next(dialog).click();
    const data = dialog.locator('[data-wiz-step="data"]');
    await data.waitFor({ timeout: 10000 });
    await dialog.locator('[data-wiz-kind="choose"]').click();
    assert.deepEqual(await pillsOf(dialog), PILLS, 'choosing myself keeps the seven steps');
    assert.equal(await next(dialog).isDisabled(), true, 'Next also waits for a data pick');
    assert.doesNotMatch(await dialog.innerText(), /Your discovery so far/, 'REQ-606: no side card'); // was: the side card shows the business
    await data.getByRole('checkbox', { name: 'main', exact: true }).check();
    await until(async () => !(await next(dialog).isDisabled()), 'Next is on once the name and a pick are set', 15000);
    await next(dialog).click();
    await dialog.getByRole('button', { name: 'Back', exact: true }).click();
    await dialog.getByRole('button', { name: 'Back', exact: true }).click();
    await dialog.getByRole('button', { name: 'Back', exact: true }).click();
    assert.equal(await dialog.locator('[data-wiz-step="start"]').getByPlaceholder(BUSINESS).inputValue(), 'Example Co', 'Back keeps what was typed');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('REQ-577 5 / REQ-578: the Data step holds the find or choose segmented choice; choosing myself shows the production-catalog advice (REQ-606; was the Which data? step)', async () => {
  const { ui, dialog } = await openWizard({ ...EMPTY, catalogs: ['main', 'dev_sandbox'] });
  try {
    await toData(dialog, 'find');
    const data = dialog.locator('[data-wiz-step="data"]');
    const find = dialog.locator('[data-wiz-kind="find"]');
    const choose = dialog.locator('[data-wiz-kind="choose"]');
    assert.ok((await find.innerText()).includes(KIND_TEXT.find));
    assert.ok((await choose.innerText()).includes(KIND_TEXT.choose));
    assert.equal(await find.getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await pillsOf(dialog), PILLS, 'the find choice shows the same seven steps');
    await choose.click();
    assert.equal(await choose.getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await pillsOf(dialog), PILLS, 'REQ-600: choosing myself differs from find only inside the data step');
    await data.getByRole('checkbox', { name: 'main', exact: true }).waitFor({ timeout: 15000 });
    assert.equal((await data.locator('[data-production-advice]').innerText()).trim(), PRODUCTION_CATALOG_ADVICE, 'RC11-B3-02: the advice shows on the choose picker before anything is ticked');
    await data.getByRole('checkbox', { name: 'dev_sandbox', exact: true }).check();
    await data.getByRole('button', { name: 'Why?' }).click(); // REQ-606 T-606-12: with a dev warning the one copy of the advice waits behind Why?
    assert.equal(await data.locator('[data-production-advice]').count(), 1, 'one copy of the advice after a dev pick');
    assert.equal(await data.locator('[data-wiz-step="find"]').count(), 0);
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('REQ-577 6-8 / REQ-578: choose myself, Review and start with More settings (Goals, Settings without Operation) launches one Discover run (REQ-606; was Goals/Settings in the Advanced step)', async () => {
  const { ui, dialog } = await openWizard();
  const { page } = ui;
  let classifyBody = '';
  page.on('request', (r) => { if (/scope\/classify/.test(r.url())) classifyBody = r.postData() || ''; });
  try {
    await toData(dialog);
    const data = dialog.locator('[data-wiz-step="data"]');
    await data.getByRole('checkbox', { name: 'main', exact: true }).check();
    await until(async () => !(await next(dialog).isDisabled()), 'Next is on once a catalog is picked', 15000);
    for (const id of ['tree', 'links', 'filters', 'domains', 'review']) {
      await until(async () => !(await next(dialog).isDisabled()), `Next is on before ${id}`, 15000);
      await next(dialog).click();
      await dialog.locator(`[data-wiz-step="${id}"]`).waitFor({ timeout: 10000 });
    }
    // REQ-606: Goals and Settings are inside "More settings (optional)" on Review and start
    const advanced = dialog.locator('[data-wiz-step="review"]');
    await advanced.locator('details[data-wiz-advanced] summary').click();
    for (const label of ['Generation instructions', 'Business priorities']) assert.ok(await advanced.getByText(label, { exact: false }).count() > 0, `${label} is on Goals`);
    await advanced.getByRole('button', { name: 'Settings', exact: true }).click();
    await advanced.getByText('Discovery type', { exact: false }).first().waitFor();
    await advanced.getByRole('button', { name: /More settings/ }).click();
    assert.equal(await advanced.getByText('Operation', { exact: true }).count(), 0, 'Operation is gone from the settings (REQ-578)');
    assert.doesNotMatch(await dialog.innerText(), /Generate Use Cases/, 'no Generate Use Cases anywhere in the wizard');
    assert.equal(await advanced.locator('select option', { hasText: 'Generate Use Cases' }).count(), 0);
    await dialog.locator('[data-wiz-start]').click();
    await until(async () => (await page.evaluate(() => window.__launchCalls.length)) === 1, 'one run was sent', 20000);
    const call = await page.evaluate(() => window.__launchCalls[0]);
    assert.equal(call.options.params['15_operation'], 'Discover Use Cases');
    assert.equal(call.options.params['00_business_name'], 'Example Co');
    assert.match(classifyBody, /main/, 'REQ-600: the ticked catalog is the scope the launch plan is built from'); // was 01_uc_metadata ^main
    await until(async () => (await page.locator('output[aria-label="Launched"]').innerText()).endsWith(':99'), 'the Start page hears the launch (run 99)', 15000);
    assert.equal(await page.evaluate(() => window.__launchCalls.length), 1, 'exactly one launch');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('REQ-577 6: on the find path the table election is set by the plan (REQ-606: Data find, Review More settings)', async () => {
  const { ui, dialog } = await openWizard();
  try {
    await toData(dialog, 'find');
    for (const id of ['tree', 'links', 'filters', 'domains', 'review']) {
      await until(async () => !(await next(dialog).isDisabled()), `Next is on before ${id}`, 20000);
      await next(dialog).click();
      await dialog.locator(`[data-wiz-step="${id}"]`).waitFor({ timeout: 10000 });
    }
    const advanced = dialog.locator('[data-wiz-step="review"]');
    await advanced.locator('details[data-wiz-advanced] summary').click();
    await advanced.getByRole('button', { name: 'Settings', exact: true }).click();
    await advanced.getByRole('button', { name: /More settings/ }).click();
    await advanced.getByText(TABLE_ELECTION_BY_PLAN).waitFor({ timeout: 5000 });
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('REQ-578 / REQ-579: the Match path is Start, Your use cases, Data, Classify, Links, Domains, Review and start, with its own title and no result screen (REQ-606)', async () => {
  const { ui, dialog: first } = await openWizard();
  try {
    await first.getByPlaceholder(BUSINESS).fill('Example Co'); // REQ-606: the business name is on Start
    await next(first).click();
    await first.locator('[data-wiz-path="match"]').click();
    const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE_MATCH });
    await dialog.waitFor({ timeout: 5000 });
    assert.deepEqual(await pillsOf(dialog), MATCH_PILLS);
    await next(dialog).click();
    const usecases = dialog.locator('[data-wiz-step="usecases"]');
    await usecases.waitFor();
    const list = usecases.getByRole('textbox', { name: 'Your use cases' });
    if (await list.count()) await list.fill('Forecast weekly demand: Predict units per store and week');
    await until(async () => !(await next(dialog).isDisabled()), 'the use cases step reports ready', 10000);
    await next(dialog).click();
    const data = dialog.locator('[data-wiz-step="data"]');
    await data.waitFor();
    assert.equal(await dialog.locator('[data-wiz-step="match"]').count(), 0, 'no Match result screen in the wizard (REQ-579)');
    assert.equal(await dialog.locator('[data-wiz-data-choice]').count(), 0, 'the match path has no find choice');
    assert.equal(await dialog.locator('[data-wiz-kind]').count(), 0, 'the match path shows only the pick grid (RC11K-K09-01, 7726d44f9)');
    await data.getByRole('checkbox', { name: 'main', exact: true }).check({ timeout: 15000 });
    for (const id of ['tree', 'links', 'filters', 'domains', 'review']) {
      await until(async () => !(await next(dialog).isDisabled()), `Next is on before ${id}`, 20000);
      await next(dialog).click();
      await dialog.locator(`[data-wiz-step="${id}"]`).waitFor({ timeout: 10000 });
    }
    assert.equal(await dialog.locator('[data-wiz-start]').count(), 1, 'the last step has the start button');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

// REQ-1234: Next at the tree step (Classify) moves to Links and keeps the wizard open; Cancel still closes it.
test('REQ-1234: Next at the tree step shows the next step and the wizard stays open; Cancel still closes it', async () => {
  const { ui, dialog } = await openWizard();
  try {
    await toData(dialog);
    await dialog.locator('[data-wiz-step="data"]').getByRole('checkbox', { name: 'main', exact: true }).check();
    await until(async () => !(await next(dialog).isDisabled()), 'Next is on once a catalog is picked', 15000);
    await next(dialog).click();
    await dialog.locator('[data-wiz-step="tree"]').waitFor({ timeout: 10000 });
    await dialog.locator('[data-tree-totals]').waitFor({ timeout: 15000 });
    await until(async () => !(await next(dialog).isDisabled()), 'Next is on at the tree step', 15000);
    await next(dialog).click();
    await dialog.locator('[data-wiz-step="links"]').waitFor({ timeout: 10000 });
    assert.equal(await ui.page.getByRole('dialog', { name: WIZ_TITLE }).count(), 1, 'the wizard stays open after Next');
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await until(async () => (await ui.page.getByRole('dialog', { name: WIZ_TITLE }).count()) === 0, 'Cancel closes the wizard', 10000);
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});
