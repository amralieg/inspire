// REQ-608 s1 chunk 1: Value wizard Data step. value#5 fixed dialog frame, value#7 measure box below the cards and collapsed,
// value#1 date column as icon cards, value#2 icon per scope card, value#4 the count is printed once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { PLAN, fakeYearly, mountScopeRoutes, openCard, openWizard, mountWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const OWNER = ['owner', 'example.com'].join('@');
const ME = { me: { userName: OWNER, displayName: 'Owner' } };
const ID = 'N01-U01';
const MONEY = { rule: 'gains', sign: { column: 'delta' }, currency: 'per_currency', value: { method: 'column', column: 'amount', currency: 'USD' } };
const yearly = { verb: 'REDUCE COST', period: 'Per Year', estimated: false, calculated: true, currency: 'USD', total: { unit: 'USD', amount: 2390000 }, parts: [],
  groups: { grouping_label: 'By region', covered: 3, of: 3 }, case_noun: 'review case', attribution_pct: 100, version: 3, stale: false };
const state = () => ({ puts: [],
  answers: { [ID]: { version: 3, answers: { shape: 2, currency: 'USD', attribution_pct: 100, drivers: {}, calculated: true, money: MONEY }, yearly, saved_at: '2026-11-20T10:42:00Z', saved_by: 'sara@example.com', stale: false } },
  totals: { run: { totals: [], n: 1, n_calculated: 0, n_estimated: 0, n_none: 0, n_measured: 0, by_verb: [] }, use_cases: { [ID]: { status: 'calculated', verb: 'REDUCE COST', amount: 2390000, currency: 'USD' } } } });

// The value panel (it passes the measure box to the dialog), opened on the Data step.
async function openPanel(s = state()) {
  const mount = (app) => {
    mountScopeRoutes(app);
    app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(s.totals));
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: s.answers }));
    app.post('/api/inspire/value/case-plan', (_req, res) => res.json({ plan: PLAN }));
    app.post('/api/inspire/value/preview', (req, res) => res.json({ yearly: fakeYearly(req.body) }));
  };
  const ui = await openUi('valuePanel', ME, '', { mount });
  const panel = ui.page.locator('[data-mvp-value]');
  await panel.waitFor({ timeout: 15000 });
  await panel.getByRole('button', { name: 'Edit', exact: true }).click();
  const dialog = ui.page.getByRole('dialog', { name: /^Calculating Value at Stake for / });
  await dialog.waitFor();
  await dialog.locator('[data-wizard-page="scope:choice"]').waitFor({ timeout: 15000 });
  return { ui, dialog };
}
const box = (loc) => loc.evaluate(async (el) => { await Promise.all(el.closest('[role=dialog]')?.getAnimations().map((a) => a.finished) || []); const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, height: r.height }; });

test('value#5 F1: the dialog keeps one size and its footer stays put from the Data step to the next', async () => {
  const { ui, dialog } = await openPanel();
  try {
    const next = dialog.getByRole('button', { name: 'Next', exact: true });
    const first = { frame: await box(dialog), foot: await box(next) };
    await next.click();
    await dialog.locator('[data-wizard-page="kinds"]').waitFor({ timeout: 15000 });
    const second = { frame: await box(dialog), foot: await box(next) };
    assert.deepEqual(second, first);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('value#7 A4: the measure box sits below the scope cards and starts collapsed', async () => {
  const { ui, dialog } = await openPanel();
  try {
    const cards = await box(dialog.locator('[data-wizard-page="scope:choice"]'));
    const measure = dialog.locator('[data-measure-settings]');
    assert.ok((await box(measure)).top >= cards.bottom - 1, 'measure box is below the cards');
    assert.equal(await measure.locator('[data-measure-row]').first().isVisible(), false);
    assert.equal(await measure.getByRole('radio', { name: 'Keep' }).isVisible(), false);
    await measure.locator('summary').click();
    assert.equal(await measure.locator('[data-measure-row]').first().isVisible(), true);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

async function openData() {
  const { ui, card, page } = await openCard(mountWizard());
  const dialog = await openWizard(page, card);
  await dialog.locator('[data-wizard-page="scope:choice"]').waitFor({ timeout: 15000 });
  return { ui, dialog };
}

test('value#1 B5: the date column is 2 icon option cards, not a select', async () => {
  const { ui, dialog } = await openData();
  try {
    const facts = dialog.locator('[data-wizard-page="scope:facts"]');
    assert.equal(await facts.locator('select').count(), 0);
    await facts.getByRole('button', { name: 'Change' }).click(); // REQ-650: the cards open from Change
    const cards = facts.locator('[data-option-card]');
    assert.deepEqual(await cards.evaluateAll((els) => els.map((e) => e.getAttribute('data-option-card'))), ['created_at', 'shipped_at']);
    for (const c of await cards.all()) assert.equal(await c.locator('svg').count() >= 1, true);
    assert.equal(await facts.locator('[data-option-card="created_at"]').getAttribute('aria-checked'), 'true');
    await facts.locator('[data-option-card="shipped_at"]').click();
    await dialog.locator('[data-scope-facts]').filter({ hasText: 'dated by shipped at' }).waitFor();
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('value#2 B5: each of the 3 scope cards has one icon', async () => {
  const { ui, dialog } = await openData();
  try {
    const cards = dialog.locator('[data-scope-choice]');
    assert.equal(await cards.count(), 3);
    for (const c of await cards.all()) assert.equal(await c.locator('svg').count(), 1);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('value#4 C1: the record count and date range are printed once; the All data card says All records', async () => {
  const { ui, dialog } = await openData();
  try {
    const text = await dialog.locator('[data-wizard-page="data"]').innerText();
    assert.equal(text.split('3,412,880').length - 1, 1);
    assert.match(await dialog.locator('[data-scope-choice="all"]').innerText(), /All records/);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

// ---- chunk 2: proposal#4, proposal#25 (Data step choice), home#19, home#20 (I don't have data) ----
test('proposal#4/#25 C2 B5: the Data step find-or-choose is 2 icon cards with their hint, not a segmented row', async () => {
  const ui = await openUi('wizStep', {}, '&step=data', { init: (page) => page.addInitScript(() => { window.__WIZ_DRAFT__ = {}; }) });
  try {
    const step = ui.page.locator('[data-wiz-step="data"]');
    await step.waitFor({ timeout: 15000 });
    const cards = step.locator('button[data-wiz-kind]');
    assert.equal(await cards.count(), 2);
    for (const c of await cards.all()) {
      assert.equal(await c.locator('svg').count(), 1);
      assert.ok((await c.boundingBox()).height >= 56, 'card is 56px or taller');
      assert.ok((await c.innerText()).split('\n').length >= 2, 'label and hint');
    }
    assert.equal(await step.getByText('Which data should go/inspire use?').count(), 0, 'the heading is not repeated inside the step');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('home#19 B5: each Discovery Type card has one icon next to its radio and label', async () => {
  const ui = await openUi('generate', {}, '');
  try {
    for (const mode of ['Standard Discovery', 'AI Enhanced Discovery']) {
      const card = ui.page.locator(`[data-demo-discovery="${mode}"]`);
      assert.equal(await card.locator('input[type=radio]').count(), 1);
      assert.equal(await card.locator('svg').count(), 1, `${mode} has an icon`);
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('home#20 A4: with no workspace the reason is the helper line under the disabled button, not a banner above the form', async () => {
  const ui = await openUi('generate', {}, '&step=noauth');
  try {
    const submit = ui.page.locator('button[type="submit"]');
    assert.equal(await submit.isDisabled(), true);
    const note = ui.page.getByText('Connect your workspace first in Workspace setup.');
    assert.equal(await note.count(), 1);
    assert.ok((await note.boundingBox()).y > (await submit.boundingBox()).y, 'the reason sits below the button');
    assert.equal(await submit.getAttribute('aria-describedby'), await note.getAttribute('id'));
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
