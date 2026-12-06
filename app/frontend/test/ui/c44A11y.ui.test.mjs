// C44 W04 (REQ-806 item 13; AX-1 to AX-3, automatable parts): accessibility checks on the main screens and dialogs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, goToStep, nextUntil } from './uiSupport.mjs';
import { STUDIO_STATE } from './implementFixtures.js';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';
import { scan, problems, tabReach, escapeReturnsFocus } from './a11yAudit.mjs';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
  app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
};
const ME = { me: { userName: 'owner@example.com' } };
const REVIEW = { ...REVIEW_STATE, sessions: REVIEW_SESSIONS, results: REVIEW_RESULTS };

const openValueDialog = async (page) => {
  const card = page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').filter({ hasText: 'Predict churn' });
  await card.locator('[data-value-calculate]').click();
  const dialog = page.getByRole('dialog', { name: /^Calculating Value at Stake for / });
  await dialog.waitFor();
  return dialog;
};
const openDocsDialog = async (page) => {
  await page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();
  await page.getByRole('checkbox', { name: 'Select Predict churn', exact: true }).check();
  await page.locator('[data-value-bulk-bar]').getByRole('button', { name: /Generate docs/ }).click();
  const dialog = page.getByRole('dialog', { name: /Generate documents/ });
  await dialog.waitFor();
  return dialog;
};
const REVIEW_READY = (p) => p.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();

const SURFACES = {
  'build page': { open: ['implement', STUDIO_STATE], ready: (p) => p.getByRole('heading', { name: 'Build', exact: true }).waitFor() },
  'value dialog': { open: ['results', REVIEW, '', { mount }], ready: async (p) => { await REVIEW_READY(p); await openValueDialog(p); } },
  'generate docs dialog': { open: ['results', REVIEW, '', { mount }], ready: async (p) => { await openDocsDialog(p); } },
  'start wizard, second step': { open: ['wizard', ME, '', { build: null }], ready: async (p) => {
    await p.getByRole('heading', { name: 'How should I build the App?', exact: true }).waitFor();
    await p.getByRole('button', { name: /^Next/ }).click();
    await p.locator('[data-wizard-header] [aria-current="step"]').waitFor();
  } },
  'start wizard, first step': { open: ['wizard', ME, '', { build: null }], ready: (p) => p.getByRole('heading', { name: 'How should I build the App?', exact: true }).waitFor() },
  'review list': { open: ['results', REVIEW, '', { mount }], ready: (p) => p.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor() },
};

for (const [name, s] of Object.entries(SURFACES)) {
  test(`AX-1 ${name}: names, alt text, labels, tabindex, dialogs and contrast`, async () => {
    const ui = await openUi(...s.open);
    try {
      await s.ready(ui.page);
      const found = await scan(ui.page);
      assert.deepEqual(problems(found), []);
    } finally { await ui.close(); }
  });
}

test('AX-1 the scan catches planted defects and passes clean markup (must-fail, must-keep)', async () => {
  const ui = await openUi(...SURFACES['review list'].open);
  try {
    await SURFACES['review list'].ready(ui.page);
    await ui.page.evaluate(() => {
      const host = document.createElement('div'); host.id = 'ax-plant';
      host.innerHTML = '<button><svg width="10" height="10"></svg></button><img src="x.png" width="10" height="10"><input type="text"><div tabindex="3">t</div>'
        + '<div role="dialog" style="width:50px;height:50px">d</div><p style="color:#bbb;background:#fff">faint</p>'
        + '<button aria-label="Fine">ok</button><input aria-label="Name"><p style="color:#111;background:#fff">dark</p>';
      document.body.append(host);
    });
    const found = await scan(ui.page, '#ax-plant');
    assert.equal(found.unnamed.length, 2, 'the unnamed icon button and the unnamed input');
    assert.equal(found.noAlt.length, 1);
    assert.equal(found.unlabelled.length, 1);
    assert.equal(found.positiveTabindex.length, 1);
    assert.equal(found.badDialogs.length, 1);
    assert.equal(found.lowContrast.length, 1, 'only the faint text');
  } finally { await ui.close(); }
});

// AX-2: every modal dialog closes on Escape and gives focus back to the control that opened it.
const DIALOGS = {
  'value dialog': { opener: (p) => p.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').filter({ hasText: 'Predict churn' }).locator('[data-value-calculate]'),
    dialog: (p) => p.getByRole('dialog', { name: /^Calculating Value at Stake for / }), holder: '[data-use-case-row]' },
  'generate docs dialog': { before: (p) => p.getByRole('checkbox', { name: 'Select Predict churn', exact: true }).check(),
    opener: (p) => p.locator('[data-value-bulk-bar]').getByRole('button', { name: /Generate docs/ }), dialog: (p) => p.getByRole('dialog', { name: /Generate documents/ }) },
};
for (const [name, d] of Object.entries(DIALOGS)) {
  test(`AX-2 ${name}: Escape closes it and focus returns to the opener`, async () => {
    const ui = await openUi('results', REVIEW, '', { mount });
    try {
      await REVIEW_READY(ui.page);
      await d.before?.(ui.page);
      const ok = await escapeReturnsFocus(ui.page, d.opener(ui.page), d.dialog(ui.page), d.holder);
      assert.equal(ok, true);
    } finally { await ui.close(); }
  });
}

test('AX-2 Tab keeps focus inside an open modal dialog and reaches every control in it', async () => {
  const ui = await openUi('results', REVIEW, '', { mount });
  try {
    await REVIEW_READY(ui.page);
    const dialog = await openValueDialog(ui.page);
    await dialog.evaluate((el) => el.setAttribute('data-ax-scope', ''));
    const r = await tabReach(ui.page, '[data-ax-scope]');
    assert.equal(r.escaped, false, 'focus never leaves the dialog');
    assert.deepEqual(r.missed, [], 'every tabbable control is reached');
  } finally { await ui.close(); }
});

test('AX-2 Tab keeps focus inside the Generate docs dialog and reaches every control on its first page', async () => {
  const ui = await openUi('results', REVIEW, '', { mount });
  try {
    const dialog = await openDocsDialog(ui.page);
    await dialog.evaluate((el) => el.setAttribute('data-ax-scope', ''));
    const r = await tabReach(ui.page, '[data-ax-scope]');
    assert.equal(r.escaped, false, 'focus never leaves the dialog');
    assert.deepEqual(r.missed, [], 'every tabbable control is reached');
  } finally { await ui.close(); }
});

for (const [name, s] of Object.entries({ 'start wizard, first step': SURFACES['start wizard, first step'], 'start wizard, second step': SURFACES['start wizard, second step'], 'review list': SURFACES['review list'] })) {
  test(`AX-2 ${name}: Tab reaches every control on the page`, async () => {
    const ui = await openUi(...s.open);
    try {
      await s.ready(ui.page);
      const r = await tabReach(ui.page, 'body', { limit: 200 });
      assert.deepEqual(r.missed, [], 'every visible control is reached by Tab');
    } finally { await ui.close(); }
  });
}
