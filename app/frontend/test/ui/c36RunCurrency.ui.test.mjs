// c36 acceptance (REQ-789, REQ-790, REQ-792, REQ-UPG-01): the currency is chosen once per run, on step 1 of the start wizard, and the value wizard only shows it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';
import { mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };
const next = (dialog) => dialog.getByRole('button', { name: /^(Next|Find suitable for me)$/ });
const CLASSIFY = { partial: false, catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 1, children: [
  { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 1, children: [
    { level: 'table', name: 'orders', fqn: 'main.sales.orders', in: true, reason: 'Business table', tables: 1 }, { level: 'table', name: 'items', fqn: 'main.sales.items', in: true, reason: 'Business table', tables: 1 }] }] }] };
const DOMAINS = { domains: [{ name: 'Order', tables: ['main.sales.orders', 'main.sales.items'], subdomains: [] }] };

async function openStart(mount = () => {}) {
  const ui = await openUi('choose', EMPTY, '', { mount });
  await ui.page.locator('[data-start-new]').first().click();
  const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.locator('[data-wiz-step="start"]').waitFor({ timeout: 15000 });
  return { ui, dialog };
}
const currencyBox = (dialog) => dialog.getByRole('combobox', { name: /Currency/ });

test('REQ-789 1: step 1 shows business name, then currency (USD), then the profile picker, and no path buttons; step 2 has the path buttons', async () => {
  const { ui, dialog } = await openStart();
  try {
    const step = dialog.locator('[data-wiz-step="start"]');
    const y = async (loc) => (await loc.boundingBox()).y;
    const name = step.getByPlaceholder(BUSINESS);
    await currencyBox(dialog).waitFor();
    assert.ok(await y(name) < await y(currencyBox(dialog)), 'name above currency');
    assert.ok(await y(currencyBox(dialog)) < await y(step.locator('[data-launch-profile]')), 'currency above profile');
    assert.equal(await currencyBox(dialog).inputValue(), 'USD $ US Dollar');
    assert.equal(await dialog.locator('[data-wiz-path]').count(), 0, 'step 1 has no path buttons');
    assert.equal(await next(dialog).isDisabled(), true, 'Next waits for a name');
    await name.fill('Example Co');
    assert.equal(await next(dialog).isDisabled(), false, 'a name is enough: no profile and no path needed on step 1');
    await next(dialog).click();
    await dialog.locator('[data-wiz-path="discover"]').waitFor({ timeout: 10000 });
    assert.equal(await dialog.locator('[data-wiz-path="match"]').count(), 1);
    assert.equal(await next(dialog).isDisabled(), true, 'Next waits for a path');
    await dialog.locator('[data-wiz-path="discover"]').click();
    assert.equal(await next(dialog).isDisabled(), false);
  } finally { await ui.close(); }
});

test('REQ-790 2: the profile picker on step 1 is optional and carries no warning icon or warning colour', async () => {
  const { ui, dialog } = await openStart();
  try {
    const picker = dialog.locator('[data-wiz-step="start"] [data-launch-profile]').first();
    await picker.waitFor();
    const holder = picker.locator('xpath=ancestor::label[1]');
    assert.match(await holder.innerText(), /optional/i, 'the picker says it is optional');
    assert.equal(await holder.locator('svg.lucide-ban, svg.lucide-triangle-alert, svg.lucide-alert-triangle, svg.lucide-circle-alert, [class*="text-warning-fg"]').count(), 0, 'no danger icon or warning styling');
  } finally { await ui.close(); }
});

test('REQ-789 4: the chosen currency is kept in the wizard draft and sent as the run currency in the launch params', async () => {
  const sent = [];
  const mount = (app) => {
    app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 1 }] }));
    app.post('/api/inspire/scope/classify', (_req, res) => res.json(CLASSIFY));
    app.post('/api/relationships', (_req, res) => res.json({ suggestions: [] }));
    app.post('/api/inspire/domains/propose', (_req, res) => res.json(DOMAINS));
    app.post('/api/inspire/runplans/launch', (req, res) => { sent.push(req.body); res.json({ session_id: '9101', runs: (req.body.runs || []).map((r) => ({ plan_id: r.plan.plan_id, status: 'running', job_run_id: '77' })) }); });
  };
  const { ui, dialog } = await openStart(mount);
  try {
    const box = currencyBox(dialog);
    await box.click();
    await box.fill('dirham');
    await box.press('Enter');
    assert.match(await box.inputValue(), /^AED /);
    await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    await until(async () => (await ui.page.evaluate(() => Object.entries(sessionStorage).map(([, v]) => v).join('|'))).includes('"currency":"AED"'), 'the draft holds AED', 10000);
    await next(dialog).click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next(dialog).click();
    await dialog.locator('[data-wiz-kind="find"]').click();
    for (const id of ['tree', 'links', 'filters', 'domains', 'runs']) {
      await until(async () => !(await next(dialog).isDisabled()), `${id} ready`, 20000);
      await next(dialog).click();
      await dialog.locator(`[data-wiz-step="${id === 'runs' ? 'runsPlan' : id}"]`).waitFor({ timeout: 15000 });
      await until(async () => !/Loading this step/.test(await dialog.locator(`[data-wiz-step="${id === 'runs' ? 'runsPlan' : id}"]`).innerText()), `${id} loaded`, 20000);
    }
    await dialog.locator('[data-wiz-start]').click();
    await until(() => sent.length === 1, 'one run-plan launch', 20000);
    assert.equal(sent[0].params.currency, 'AED', 'the launch params carry the run currency');
  } finally { await ui.close(); }
});

const savedIn = (currency) => ({ version: 2, saved_at: '2026-11-20T10:00:00Z', saved_by: 'amr@example.com', answers: { currency, attribution_pct: 100, drivers: {} },
  yearly: { verb: 'INCREASE REVENUE', period: 'Per Year', estimated: true, entries: [{ kind: 'money', unit: currency, amount: 1000 }], total: { unit: currency, amount: 1000 }, parts: [] } });

test('REQ-790 5 and REQ-UPG-01 6: the value wizard and the Edit value form show the currency as a label, with no picker; an old value keeps its saved currency', async () => {
  const { ui, card, page } = await openCard(mountWizard({ saved: savedIn('EUR') }));
  try {
    const dialog = await openWizard(page, card);
    await dialog.locator('[data-run-currency]').waitFor({ timeout: 15000 });
    assert.match(await dialog.locator('[data-run-currency]').innerText(), /EUR/, 'no run currency is known, so the saved value currency shows');
    assert.equal(await dialog.getByRole('combobox', { name: /Currency/ }).count(), 0, 'no currency picker in the value wizard');
    await dialog.getByRole('button', { name: /Close|Cancel/ }).first().click();
    await card.getByRole('button', { name: 'Edit value' }).click();
    const panel = page.getByRole('dialog', { name: 'Edit value' });
    await panel.getByRole('button', { name: 'Let me add manually' }).click();
    assert.match(await panel.locator('[data-run-currency]').innerText(), /EUR/);
    assert.equal(await panel.getByRole('combobox').count(), 0, 'no currency picker in the Edit value form');
  } finally { await ui.close(); }
});

test('REQ-UPG-01 6: a run with neither a run currency nor a saved value currency shows USD and does not crash', async () => {
  const { ui, card, page } = await openCard(mountWizard({ saved: null }));
  try {
    const dialog = await openWizard(page, card);
    await dialog.locator('[data-run-currency]').waitFor({ timeout: 15000 });
    assert.match(await dialog.locator('[data-run-currency]').innerText(), /USD/);
    assert.deepEqual(ui.pageErrors.filter((l) => !/status of 40[13]/.test(l)), []);
  } finally { await ui.close(); }
});
