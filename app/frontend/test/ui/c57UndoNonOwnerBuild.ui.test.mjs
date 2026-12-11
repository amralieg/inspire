// REQ-INS-AMR-34 (BUG-16 residual): the value history's Undo is owners-only on the server, so on the Build page and in the MVP wizard's value panel a person whose
// session row says mayEdit false sees it disabled with the reason, as on Results (c49UndoNonOwner.ui.test.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { DEFAULTS, calcNowFrom, goTo, mountWizard } from './valueWizardSupport.mjs';
import { REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';
import { built } from './implementFixtures.js';

test.after(closeBrowser);

const yearly = (amount) => ({ verb: 'INCREASE REVENUE', period: 'Per Year', estimated: true, entries: [{ kind: 'money', unit: 'USD', amount }], basis: { sampled_records: 1200, eligible_records: 48000, days: 90 } });
const ANSWERS = { currency: 'USD', attribution_pct: 100, drivers: { time_saved: { events_per_year: 1200, people: 2, hours_before: 3, hours_after: 1, cost_per_hour: 150 } } };
const SAVED = { version: 2, saved_at: '2026-11-20T10:00:00Z', saved_by: 'amr@example.com', yearly: yearly(777000), answers: ANSWERS };
const HISTORY = [
  { version: 2, saved_at: '2026-11-20T10:00:00Z', saved_by: 'amr@example.com', note: '', answers: ANSWERS, yearly: yearly(777000) },
  { version: 1, saved_at: '2026-11-19T10:00:00Z', saved_by: 'sam@example.com', note: '', answers: ANSWERS, yearly: yearly(300000) },
];
const WHY = /owner of the use case, or an App manager/;
const NOTMEASURED = JSON.stringify({ status: 'not measured yet', text: 'Value not measured yet: measure Weekly sales with its KPI query.' });
const EVIDENCE = (...tables) => JSON.stringify({ tables: Object.fromEntries(tables.map((t) => [t, { columns: [] }])) });
const USE_CASES = [{ id: 'N01-U01', use_case: 'Predict churn', name_with_technique: 'Predict churn', primary_table: 'main.s.orders', tables_involved: 'main.s.orders', value_estimate: NOTMEASURED, inspire_score: '4.2', data_evidence: EVIDENCE('main.s.orders') },
  { id: 'N01-U02', use_case: 'Score upsell', name_with_technique: 'Score upsell', primary_table: 'main.s.orders', tables_involved: 'main.s.orders', value_estimate: NOTMEASURED, inspire_score: '4.0', data_evidence: EVIDENCE('main.s.orders') }];

async function dialogUndo(page) {
  const dialog = page.getByRole('dialog', { name: /^Calculating Value at Stake for / });
  await dialog.waitFor({ timeout: 20000 });
  await dialog.locator('[data-wizard-page], [role="alert"]').or(dialog.getByRole('button', { name: 'Recalculate' })).first().waitFor({ timeout: 20000 }); // settle: the summary or a page
  const recalc = dialog.getByRole('button', { name: 'Recalculate' });
  if (await recalc.count()) await recalc.click(); // a saved value opens the summary first
  await goTo(dialog, 'terms');
  await calcNowFrom(dialog);
  await dialog.locator('[data-history-row]').first().waitFor({ timeout: 15000 });
  const undo = dialog.getByRole('button', { name: 'Undo' });
  await undo.first().waitFor({ state: 'visible', timeout: 15000 }); // the Undo control is reached before any assertion on it
  return undo;
}

// The Build page: the Calculate value dialog the use case's value line opens.
const buildMount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  mountWizard({ saved: SAVED, history: HISTORY })(app);
};
async function buildPageUndo(mayEdit) {
  const sessions = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, mayEdit } : s));
  const ui = await openUi('app', { ...REVIEW_STATE, sessions, useCases: USE_CASES, history: [built({ use_case_id: 'N01-U01' })] }, '', { mount: buildMount });
  const { page } = ui;
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(() => !document.body.innerText.includes('Connecting to workspace'), null, { timeout: 20000 });
  await page.evaluate(() => { window.location.hash = '#/build/42/N01-U01'; });
  await page.locator('[aria-label="Use case"]').waitFor({ timeout: 20000 });
  // The live use case N01-U01 is the open one; its unmeasured sibling N01-U02 shows the trigger that opens the value dialog.
  const row = page.locator('[data-next-step-row="N01-U02"]');
  await row.waitFor({ state: 'visible', timeout: 20000 });
  await row.locator('[data-value-set-rule], [data-measure-value]').first().click();
  return { ui, button: await dialogUndo(page) };
}

test('INS-AMR-34: a reader (mayEdit false) on the Build page sees Undo disabled with a plain reason', async () => {
  const { ui, button } = await buildPageUndo(false);
  try {
    assert.equal(await button.isDisabled(), true);
    assert.match(await button.getAttribute('title'), WHY);
  } finally { await ui.close(); }
});

test('INS-AMR-34: the launcher (mayEdit true) on the Build page still has an enabled Undo', async () => {
  const { ui, button } = await buildPageUndo(true);
  try { assert.equal(await button.isDisabled(), false); } finally { await ui.close(); }
});

// The MVP wizard's value panel: its Calculate button opens the same dialog.
async function panelUndo(mayEdit) {
  const totals = { run: { totals: [], n: 1, n_calculated: 0, n_estimated: 0, n_none: 0, n_measured: 0, by_verb: [] }, use_cases: { 'N01-U01': { status: 'calculated', verb: 'REDUCE COST', amount: 120000, currency: 'USD' } } };
  const base = mountWizard({ saved: SAVED, history: HISTORY });
  const mount = (app) => { app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(totals)); base(app); };
  const ui = await openUi('valuePanel', { me: { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' } }, mayEdit ? '' : '&mayEdit=0', { mount });
  const { page } = ui;
  const trigger = page.locator('[data-mvp-value]').getByRole('button', { name: /^(Edit|Calculate)/ }).first();
  await trigger.waitFor({ state: 'visible', timeout: 20000 });
  await trigger.click();
  return { ui, button: await dialogUndo(page) };
}

test('INS-AMR-34: a reader (mayEdit false) in the MVP value panel sees Undo disabled with a plain reason', async () => {
  const { ui, button } = await panelUndo(false);
  try {
    assert.equal(await button.isDisabled(), true);
    assert.match(await button.getAttribute('title'), WHY);
  } finally { await ui.close(); }
});

test('INS-AMR-34: the launcher (mayEdit true) in the MVP value panel still has an enabled Undo', async () => {
  const { ui, button } = await panelUndo(true);
  try { assert.equal(await button.isDisabled(), false); } finally { await ui.close(); }
});
