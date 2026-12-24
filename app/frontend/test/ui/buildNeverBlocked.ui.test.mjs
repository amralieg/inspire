// REQ-483 (FX-78) + RC5-BLD-04: a Build is never disabled by app read access; a table the App cannot read only shows the warning.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILD_IT, closeBrowser, expandBuild, idle, openUi, toSummary, until } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { openReader } from './reviewRows.mjs';
import { built, STUDIO_STATE } from './implementFixtures.js';

test.after(closeBrowser);

const ME = { me: { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' } };
const GRANT = 'GRANT MANAGE ON TABLE `main`.`s`.`orders` TO `inspire-sp`';
const BY_YOU = { tables: ['main.s.orders'], grant: [GRANT], text: 'When the build starts, Inspire uses your permissions to let the App it makes read main.s.orders' };

async function open({ reads, byYou }) {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  const submits = [];
  await page.route('**/api/inspire/implement/plan**', async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    const summary = { ...json.summary };
    if (reads) summary.app_reads = reads;
    if (byYou) summary.app_reads_by_you = byYou;
    await route.fulfill({ response, json: { ...json, summary } });
  });
  await page.route('**/api/inspire/implement/submit', (route) => {
    submits.push(route.request().postData());
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ mode: 'mvp', use_case_id: 'N01-U01', run_id: '991', warnings: [] }) });
  });
  await toSummary(page);
  return { ui, page, submits };
}

test('no source the App cannot read: Build is on, no "Send this to", no grant line', async () => {
  const { ui, page, submits } = await open({});
  try {
    const build = page.getByRole('button', { name: BUILD_IT, exact: true });
    await page.waitForFunction((label) => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === label && !b.disabled), BUILD_IT, { timeout: 30000 });
    assert.equal(await page.getByText(/Send this to/).count(), 0);
    assert.equal(await page.locator('[data-app-reads-blocking]').count(), 0);
    assert.equal(await page.locator('[data-app-reads-by-you]').count(), 0);
    await build.click();
    await ui.page.waitForTimeout(1500);
    assert.equal(submits.length, 1, 'Build posts the submit');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('RC5-BLD-04: a stale app_reads_by_you never covers a table the App cannot read: the warning shows and Build stays on', async () => {
  const reads = { tables: [{ table: 'main.s.orders', owner: 'owner@example.com' }], text: 'Inspire cannot share main.s.orders' };
  const { ui, page } = await open({ reads, byYou: BY_YOU });
  try {
    await page.getByRole('note', { name: 'Data the new App cannot read' }).waitFor({ timeout: 15000 });
    assert.equal(await page.locator('[data-app-reads-by-you]').count(), 0);
    assert.equal(await page.locator('[data-app-reads-blocking]').count(), 0);
    assert.equal(await page.getByRole('button', { name: BUILD_IT, exact: true }).isDisabled(), false);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('RC5-BLD-04: a table owned by someone else: the warning shows once, no GRANT box, Build stays on', async () => {
  const reads = { tables: [{ table: 'main.s.returns', owner: 'data-eng' }, { table: 'main.s.refunds', owner: 'data-eng' }], text: 'Inspire cannot share main.s.returns' };
  const { ui, page } = await open({ reads });
  try {
    await page.getByRole('note', { name: 'Data the new App cannot read' }).waitFor({ timeout: 15000 });
    assert.equal(await page.locator('[data-app-reads-grant]').count(), 0);
    assert.equal(await page.locator('[data-app-reads-blocking]').count(), 0);
    assert.equal(await page.getByRole('button', { name: BUILD_IT, exact: true }).isDisabled(), false, 'Build stays on for tables someone else owns');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-593: a build that waits for access lists the tables and owners, offers Request Access, and Try again re-submits', async () => {
  const { ui, page, submits } = await open({});
  const waiting = { waiting_for_access: true, status: 'waiting for access', tables: [{ table: 'main.s.orders', owner: 'data-eng' }, { table: 'main.s.returns', owner: 'finance-ops' }] };
  await page.route('**/api/inspire/implement/submit', (route) => {
    submits.push(route.request().postData());
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(waiting) });
  });
  try {
    await page.waitForFunction((label) => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === label && !b.disabled), BUILD_IT, { timeout: 30000 });
    await page.getByRole('button', { name: BUILD_IT, exact: true }).click();
    const box = page.locator('[data-waiting-for-access]');
    await box.waitFor({ timeout: 15000 });
    const said = await box.innerText();
    for (const t of ['main.s.orders', 'data-eng', 'main.s.returns', 'finance-ops']) assert.ok(said.includes(t), `${t} in: ${said}`);
    assert.equal(await box.getByRole('button', { name: 'Request Access', exact: true }).count(), 1);
    assert.doesNotMatch(await page.locator('body').innerText(), /started|queued/i);
    assert.equal(submits.length, 1);
    await box.getByRole('button', { name: 'Try again', exact: true }).click();
    await page.waitForTimeout(1500);
    assert.equal(submits.length, 2, 'Try again posts the same build again');
    assert.deepEqual(JSON.parse(submits[1]).spec, JSON.parse(submits[0]).spec);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

// REQ-593 L7g (C1 class): every other build submit site answers waiting_for_access with the same panel and no queued placeholder.
const WAITING = { waiting_for_access: true, status: 'waiting for access', tables: [{ table: 'main.s.orders', owner: 'data-eng' }] };
const answerWaiting = (app, log) => app.post('/api/inspire/implement/submit', (req, res) => { log.submits += 1; res.json(WAITING); });
const assertPanel = async (page) => {
  const box = page.locator('[data-waiting-for-access]');
  await box.waitFor({ timeout: 15000 });
  const said = await box.innerText();
  assert.ok(said.includes('main.s.orders') && said.includes('data-eng'), said);
  assert.equal(await box.getByRole('button', { name: 'Request Access', exact: true }).count(), 1);
  return box;
};

test('REQ-593 L7g: Build page Try again that waits for access shows the panel, no queued next version', async () => {
  const log = { submits: 0 };
  const failed = built({ spec_version: 1, status: 'failed', status_message: 'the Genie build stopped on a step' });
  const ui = await openUi('implement', { ...STUDIO_STATE, history: [failed] }, '', { mount: (app) => answerWaiting(app, log) });
  const { page } = ui;
  try {
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    await expandBuild(page);
    await page.getByRole('button', { name: 'Try again', exact: true }).click();
    await until(() => log.submits === 1, 'one build submitted');
    const box = await assertPanel(page);
    await box.getByRole('button', { name: 'Try again', exact: true }).click();
    await until(() => log.submits === 2, 'Try again in the panel posts again');
    await until(async () => (await page.locator('[data-mvp-progress]').getByText(/Build progress · v2/).count()) === 0, 'no queued v2 placeholder once the waiting answer lands');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-593 L7g: Build Now on a sibling that waits for access shows the panel in its row and does not open the sibling', async () => {
  const log = { submits: 0 };
  const mount = (app) => {
    app.get('/api/defaults', (_req, res) => res.json({ envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' }));
    app.get('/api/showcase', (_req, res) => res.json({}));
    app.post('/api/inspire/implement/preflight', (_req, res) => res.json({ checks: {} }));
    answerWaiting(app, log);
  };
  const evidence = JSON.stringify({ tables: { 'main.s.orders': { columns: [] } } });
  const useCases = ['N01-U01', 'N01-U02'].map((id) => ({ id, use_case: id, name_with_technique: id, primary_table: 'main.s.orders', tables_involved: 'main.s.orders', value_estimate: '{}', data_evidence: evidence, inspire_score: '7' }));
  const ui = await openUi('app', { ...REVIEW_STATE, useCases, history: [built({ use_case_id: 'N01-U01' })] }, '', { mount });
  const { page } = ui;
  try {
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => { window.location.hash = '#/build/42/N01-U01'; });
    await page.locator('[data-build-next-step]').waitFor({ timeout: 20000 });
    const close = page.locator('button[aria-label="Close"][title="Close (Esc)"]');
    if (await close.count()) await close.first().click();
    const row = page.locator('[data-next-step-row="N01-U02"]');
    await row.getByRole('button', { name: 'Build Now', exact: true }).click();
    await until(() => log.submits === 1, 'one build submitted');
    await row.locator('[data-waiting-for-access]').waitFor({ timeout: 15000 });
    assert.equal(await row.locator('[data-waiting-for-access]').getByRole('button', { name: 'Request Access', exact: true }).count(), 1);
    assert.ok(page.url().includes('/build/42/N01-U01'), 'still on the first use case');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-593 L7g: Update the live App that waits for access shows the panel', async () => {
  const log = { submits: 0 };
  let renamed = '';
  const init = async (page) => {
    await page.route('**/api/inspire/usecase-name', async (route) => {
      renamed = JSON.parse(route.request().postData() || '{}').name;
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, name: renamed }) });
    });
    await page.route(/\/api\/inspire\/usecases\?/, async (route) => {
      const response = await route.fetch();
      const body = await response.json();
      const rows = (body.usecases || []).filter((row) => String(row.id) !== 'N01-U01');
      if (renamed) rows.push({ id: 'N01-U01', session_id: 42, use_case: 'Predict churn', Name: renamed, original_name: 'Predict churn', user_use_case_name: renamed });
      await route.fulfill({ response, json: { ...body, usecases: renamed ? rows : body.usecases } });
    });
    await page.route(/\/api\/inspire\/implement\/history\?/, async (route) => {
      if (log.submits < 1) return route.fallback();
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ history: [] }) });
    });
    await page.route('**/api/inspire/implement/submit', async (route) => {
      log.submits += 1;
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(WAITING) });
    });
  };
  const ui = await openUi('results', REVIEW_STATE, '', { init });
  const { page } = ui;
  const card = page.locator('[data-use-case-no="N01-U01"]');
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await card.waitFor();
    await idle(page);
    const reader = await openReader(page, card);
    const before = await card.locator('h3').innerText();
    await reader.getByRole('button', { name: `Rename ${before}` }).click();
    await reader.getByRole('textbox', { name: `Use case name for ${before}` }).fill('Churn early warning');
    await reader.getByRole('textbox', { name: `Use case name for ${before}` }).press('Enter');
    await page.getByRole('button', { name: 'Update the live App to show the new name' }).click();
    await until(() => log.submits === 1, 'one build submitted');
    const box = await assertPanel(page);
    await box.getByRole('button', { name: 'Try again', exact: true }).click();
    await page.getByText(/no built App to update/).first().waitFor({ timeout: 15000 });
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

// RC6-W0-02 (T-596-06): a preflight verdict that blocks the App changes what is sent, so it must not start another check.
test('RC6-W0-02: one source-check preflight per choice, even when its verdict blocks the App', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  let posts = 0;
  await page.route('**/api/inspire/implement/preflight**', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    posts += 1;
    const response = await route.fetch();
    const json = await response.json();
    await route.fulfill({ response, json: { ...json, checks: { ...json.checks, app_access: { ok: false, detail: 'the App cannot create Apps' } } } });
  });
  try {
    await toSummary(page);
    await idle(page);
    await page.waitForTimeout(3000);
    const settled = posts;
    await page.waitForTimeout(3000);
    assert.equal(posts, settled, 'no further preflight after the verdict landed');
    assert.ok(settled <= 2, `preflight POSTs while opening the wizard: ${settled}`);
  } finally { await ui.close(); }
});

test('REQ-483: a plan that still flags app_reads.blocking never disables Build or shows the Send this to box', async () => {
  const reads = { blocking: true, owners: ['data-eng'], grant: [GRANT], tables: [{ table: 'main.s.orders', owner: 'data-eng' }], text: 'Inspire cannot share main.s.orders' };
  const { ui, page, submits } = await open({ reads });
  try {
    await page.getByRole('note', { name: 'Data the new App cannot read' }).waitFor({ timeout: 15000 });
    assert.equal(await page.getByText(/Send this to/).count(), 0);
    assert.equal(await page.locator('[data-app-reads-blocking]').count(), 0);
    const build = page.getByRole('button', { name: BUILD_IT, exact: true });
    assert.equal(await build.isDisabled(), false, 'Build stays on');
    await build.click();
    await ui.page.waitForTimeout(1500);
    assert.equal(submits.length, 1);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
