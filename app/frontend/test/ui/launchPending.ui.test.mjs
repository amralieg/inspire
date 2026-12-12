// REQ-C47-WALK-B4 / D-C56-02: /api/run/check answers 200 with `pending` (and no capabilities) when the check stalls.
// That answer is not "ready": the screen says it is still checking, and Launch stays off until the check completes or the person retries.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const PENDING = { permissions: [], warnings: ['The check is slow.'], capabilities: [], pending: ['reads', 'capabilities'] };
const READY = { permissions: [], warnings: [], capabilities: ['read'] };
const STILL = /still checking reads, capabilities/i;

test('a launch whose check answers pending starts nothing, says it is still checking, and a retry that completes launches', async () => {
  let pending = true;
  const mount = (app) => app.post('/api/run/check', (_req, res) => res.json(pending ? PENDING : READY));
  const ui = await openUi('launch', { catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': ['orders'] } }, '', { mount });
  const { page, pageErrors, made } = ui;
  try {
    await page.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Acme');
    await page.locator('button[title="main"]').click();
    await page.locator('button[title="s"]').click();
    await page.locator('button[title="orders"]').click();
    await page.getByRole('button', { name: 'Start run' }).click();
    await page.locator('[data-launch-run-unsaved]').click();
    await page.getByText(STILL).first().waitFor({ timeout: 15000 });
    assert.equal(made.launches.length, 0, 'a pending check launches nothing');
    pending = false;
    await page.getByRole('button', { name: 'Start run' }).click();
    await page.locator('[data-launch-run-unsaved]').click();
    await until(() => made.launches.length === 1);
    assert.deepEqual(pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('the wizard shows still checking and keeps Next off while the Data step check is pending', async () => {
  const mount = (app) => {
    app.get('/api/inspire/value/totals', (_req, res) => res.json({ runs: [], all: { totals: [], n: 0 }, truncated: false, cap: 20 }));
    app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 3 }] }));
    app.post('/api/run/check', (_req, res) => res.json(PENDING));
  };
  const ui = await openUi('choose', { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main'] }, '&demo=1', { mount });
  try {
    await ui.page.locator('[data-start-new]').first().click();
    const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    const next = dialog.getByRole('button', { name: 'Next', exact: true });
    await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
    await next.click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next.click();
    const data = dialog.locator('[data-wiz-step="data"]');
    await data.locator('[data-wiz-kind="choose"]').click();
    await data.getByRole('checkbox', { name: 'main', exact: true }).check({ timeout: 15000 });
    await dialog.getByText(STILL).first().waitFor({ timeout: 15000 });
    assert.equal(await next.isDisabled(), true, 'Next stays off while the check is pending');
  } finally { await ui.close(); }
});

test('the Runs step treats a pending check as not ready, says still checking, and Check again with a complete answer makes it ready', async () => {
  let pending = true;
  const draft = { path: 'discover', domains: [{ name: 'Sales', tables: ['main.s.a1', 'main.s.a2'] }, { name: 'Ops', tables: ['main.s.b1'] }], hubs: [], tables: ['main.s.a1', 'main.s.a2', 'main.s.b1'] };
  const ui = await openUi('wizStep', {}, '&step=runsPlan', { init: async (page) => {
    await page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, draft);
    await page.route('**/api/run/check', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(pending ? PENDING : READY) }));
  } });
  const ready = () => ui.page.locator('output[aria-label="Step ready"]').innerText();
  try {
    const reason = ui.page.locator('[data-wiz-step="runsPlan"] [data-runs-blocked]');
    await reason.waitFor({ timeout: 15000 });
    assert.match(await reason.innerText(), STILL);
    assert.equal(await ready(), 'no', 'a pending check is not ready');
    pending = false;
    await ui.page.locator('[data-runs-check-again]').click();
    await until(async () => (await ready()) === 'yes');
  } finally { await ui.close(); }
});

async function until(fn) {
  const end = Date.now() + 15000;
  while (Date.now() < end) { if (fn()) return; await new Promise((r) => setTimeout(r, 100)); }
  assert.fail('condition not met in 15s');
}
