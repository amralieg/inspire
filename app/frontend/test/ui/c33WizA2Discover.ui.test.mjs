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
const next = (dialog) => dialog.getByRole('button', { name: /^(Next|Find suitable for me)$/ }); // the find-path Scope button carries its own name (RC5-APX-04)

const CLASSIFY = { partial: false, catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 1, children: [
  { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 1, children: [{ level: 'table', name: 'orders', fqn: 'main.sales.orders', in: true, reason: 'Business table', tables: 1 }] },
] }] };
const DOMAINS = { domains: [{ name: 'Order', tables: ['main.sales.orders'], subdomains: [{ name: 'Order Capture', tables: ['main.sales.orders'] }] }] };

// The lane B and C steps are stubs on the base and real after the merge; these tests drive both (a real step's controls are used when present).
const planMount = (app) => {
  app.post(ROUTES.planSort, (_req, res) => res.json(PLAN));
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 10, tables: 100 }] }));
  // REQ-587: the real W4 (Classify) and W6 (Domains) steps call these two routes; the shapes are those of the d2ClassifyTreeStep and d4Domains mounts.
  app.post('/api/inspire/scope/classify', (_req, res) => res.json(CLASSIFY));
  app.post('/api/inspire/domains/propose', (_req, res) => res.json(DOMAINS));
  // the Match path assigns its use cases before the Runs step (d8b mount shape)
  app.post('/api/inspire/usecases/assign', (req, res) => res.json({ use_cases: (req.body.use_cases || []).map((u) => ({ ref: u.ref, domain: 'Order', tables: ['main.sales.orders'], reason: 'Uses orders' })) }));
};
// REQ-600: both data choices launch through launchPlan; the page reads a double that records the call.
const init = (page) => page.addInitScript(() => {
  window.__launchCalls = [];
  window.__INSPIRE_RUN_PLAN_CLIENT__ = { launchPlan: async (runs, options) => { window.__launchCalls.push({ runs, options }); return { runs: [{ session_id: '7', run_id: '99' }] }; } };
});
const CHOOSE_PILLS = ['Start', 'Which data?', 'Data', 'Classify', 'Links', 'Domains', 'Runs', 'Advanced']; // REQ-600: no Business, Goals, Settings or Review step
async function openWizard(state = EMPTY) {
  const ui = await openUi('choose', state, '', { mount: planMount, init });
  await ui.page.locator('[data-start-new]').first().click();
  const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  return { ui, dialog };
}

// REQ-587 W1 -> W2: pick Discover, then Let me choose (today's flow); lands on Data (REQ-600: the Business Name sits on the Data step).
async function toChoose(dialog) {
  await dialog.locator('[data-wiz-path="discover"]').click();
  await next(dialog).click();
  await dialog.locator('[data-wiz-step="kind"] [data-wiz-kind="choose"]').click();
  await next(dialog).click();
}

async function toData(dialog) {
  await toChoose(dialog);
  await dialog.locator('[data-wiz-step="data"]').waitFor({ timeout: 10000 });
  await dialog.locator('[data-wiz-step="data"]').getByPlaceholder(BUSINESS).fill('Example Co');
}

test('REQ-577 3-4: Discover (Let me choose) shows Start, Which data?, Data, Classify, Links, Domains, Runs, Advanced; Data needs a name and keeps it (REQ-600) (must-fail on the base)', async () => {
  const { ui, dialog } = await openWizard();
  try {
    await dialog.locator('[data-wiz-path="discover"]').click();
    assert.deepEqual(await pillsOf(dialog), ['Start', 'Which data?'], 'W2 asks find or choose first');
    await next(dialog).click();
    await dialog.locator('[data-wiz-step="kind"] [data-wiz-kind="choose"]').click();
    assert.deepEqual(await pillsOf(dialog), CHOOSE_PILLS);
    await next(dialog).click();
    const business = dialog.locator('[data-wiz-step="data"]'); // REQ-600: the Business Name field sits on the Data step
    await business.getByRole('textbox', { name: /Business Name/ }).waitFor(); // REQ-600: the Business step and its heading 'Which business is this for?' are gone
    assert.ok(await business.getByText('Load a saved profile').count() > 0, 'a saved profile can be loaded here');
    assert.equal(await next(dialog).isDisabled(), true, 'Next waits for a business name');
    await business.getByPlaceholder(BUSINESS).fill('Example Co');
    assert.equal(await next(dialog).isDisabled(), true, 'a name alone is not enough: Next also waits for a data pick');
    assert.match(await dialog.innerText(), /Your discovery so far[\s\S]*Example Co/, 'the side card shows the business');
    await business.getByRole('checkbox', { name: 'main', exact: true }).check();
    await until(async () => !(await next(dialog).isDisabled()), 'Next is on once the name and a pick are set', 15000);
    await next(dialog).click();
    await dialog.getByRole('button', { name: 'Back', exact: true }).click();
    assert.equal(await dialog.locator('[data-wiz-step="data"]').getByPlaceholder(BUSINESS).inputValue(), 'Example Co', 'Back keeps what was typed');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('REQ-577 5 / REQ-578: W2 offers Let Inspire find suitable data or Let me choose; choosing myself shows the Data step with the production-catalog advice (must-fail on the base)', async () => {
  const { ui, dialog } = await openWizard();
  try {
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next(dialog).click();
    const kind = dialog.locator('[data-wiz-step="kind"]');
    await kind.getByText('Which data should Inspire use?').waitFor();
    const find = kind.locator('[data-wiz-kind="find"]');
    const choose = kind.locator('[data-wiz-kind="choose"]');
    assert.ok((await find.innerText()).includes(KIND_TEXT.find));
    assert.ok((await choose.innerText()).includes(KIND_TEXT.choose));
    assert.equal(await next(dialog).isDisabled(), true, 'Next waits for a pick');
    await find.click();
    assert.equal(await find.getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await pillsOf(dialog), ['Start', 'Which data?', 'Scope', 'Classify', 'Links', 'Domains', 'Runs', 'Advanced'], 'the find choice shows the guided steps');
    await choose.click();
    assert.equal(await choose.getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await pillsOf(dialog), CHOOSE_PILLS, 'REQ-600: choosing myself differs from find only in the data step');
    await next(dialog).click();
    const data = dialog.locator('[data-wiz-step="data"]');
    await data.waitFor({ timeout: 10000 });
    assert.equal((await data.locator('[data-production-advice]').innerText()).trim(), PRODUCTION_CATALOG_ADVICE);
    await data.getByRole('checkbox', { name: 'main', exact: true }).waitFor({ timeout: 15000 });
    assert.equal(await data.locator('[data-wiz-step="find"]').count(), 0);
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('REQ-577 6-8 / REQ-578: choose myself, Goals, Settings without Operation, Review and start launches one Discover run (must-fail on the base)', async () => {
  const { ui, dialog } = await openWizard();
  const { page } = ui;
  let classifyBody = '';
  page.on('request', (r) => { if (/scope\/classify/.test(r.url())) classifyBody = r.postData() || ''; });
  try {
    await toData(dialog);
    const data = dialog.locator('[data-wiz-step="data"]');
    await data.getByRole('checkbox', { name: 'main', exact: true }).check();
    await until(async () => !(await next(dialog).isDisabled()), 'Next is on once a catalog is picked', 15000);
    assert.match(await dialog.innerText(), /Your discovery so far[\s\S]*Example Co/, 'REQ-600: no Review step, the side card shows the business'); // was Review "Example Co"
    for (const id of ['tree', 'links', 'domains', 'runs', 'advanced']) {
      await next(dialog).click();
      await dialog.locator(`[data-wiz-step="${id}"]`).waitFor({ timeout: 10000 });
    }
    // REQ-600: Goals and Settings are the tabs of the one collapsed Advanced step
    const advanced = dialog.locator('[data-wiz-step="advanced"]');
    await advanced.locator('summary').click();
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

test('REQ-577 6: on the find path the table election is set by the plan (must-fail on the base)', async () => {
  const { ui, dialog } = await openWizard();
  try {
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next(dialog).click();
    await dialog.locator('[data-wiz-step="kind"] [data-wiz-kind="find"]').click();
    await next(dialog).click();
    await dialog.locator('[data-wiz-step="scope"]').getByPlaceholder(BUSINESS).fill('Example Co');
    for (const id of ['tree', 'links', 'domains', 'runs']) {
      await next(dialog).click();
      await dialog.locator(`[data-wiz-step="${id}"]`).waitFor({ timeout: 10000 });
    }
    await next(dialog).click();
    const advanced = dialog.locator('[data-wiz-step="advanced"]');
    await advanced.waitFor();
    await advanced.locator('summary').click();
    await advanced.getByRole('button', { name: 'Settings', exact: true }).click();
    await advanced.getByRole('button', { name: /More settings/ }).click();
    await advanced.getByText(TABLE_ELECTION_BY_PLAN).waitFor({ timeout: 5000 });
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('REQ-578 / REQ-579: the Match path is Start, Your use cases, Data, Review and start, with its own title and no result screen (must-fail on the base)', async () => {
  const { ui, dialog: first } = await openWizard();
  try {
    await first.locator('[data-wiz-path="match"]').click();
    const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE_MATCH });
    await dialog.waitFor({ timeout: 5000 });
    assert.deepEqual(await pillsOf(dialog), ['Start', 'Your use cases', 'Scope', 'Classify', 'Links', 'Domains', 'Runs', 'Advanced']);
    await next(dialog).click();
    const usecases = dialog.locator('[data-wiz-step="usecases"]');
    await usecases.waitFor();
    const list = usecases.getByRole('textbox', { name: 'Your use cases' });
    if (await list.count()) {
      await usecases.getByPlaceholder(BUSINESS).fill('Example Co');
      await list.fill('Forecast weekly demand: Predict units per store and week');
    }
    await until(async () => !(await next(dialog).isDisabled()), 'the use cases step reports ready', 10000);
    await next(dialog).click();
    const scope = dialog.locator('[data-wiz-step="scope"]');
    await scope.waitFor();
    assert.equal(await dialog.locator('[data-wiz-step="match"]').count(), 0, 'no Match result screen in the wizard (REQ-579)');
    assert.equal(await dialog.locator('[data-wiz-data-choice]').count(), 0, 'the match path has no find choice');
    for (const id of ['tree', 'links', 'domains', 'runs', 'advanced']) {
      await next(dialog).click();
      await dialog.locator(`[data-wiz-step="${id}"]`).waitFor({ timeout: 10000 });
    }
    assert.equal(await dialog.locator('[data-wiz-start]').count(), 1, 'the last step has the start button');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});
