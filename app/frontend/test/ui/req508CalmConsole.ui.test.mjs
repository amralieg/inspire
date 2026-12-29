import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi } from './uiSupport.mjs';
import { openCard, openWizard } from './valueWizardSupport.mjs';
import { mountReq507 } from './req507Support.mjs';
import { openReview } from './req512Support.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
};
const KNOWN = { ...REVIEW_STATE, knownRuns: ['42', '41'] };
const ME = { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' };
const PAGES = ['#/home', '#/start', '#/monitor/42', '#/review/42', '#/build/42', '#/run'];

for (const hash of PAGES) {
  test(`REQ-508 ${hash}: the page carries the one theme attribute and the one route transition`, async () => {
    const ui = await openUi('app', KNOWN, hash, { mount, init: (page) => page.emulateMedia({ colorScheme: 'light' }) });
    try {
      const { page } = ui;
      await page.locator('main[data-route-view]').waitFor({ timeout: 20000 });
      await idle(page);
      const read = () => page.evaluate(() => ({ theme: document.documentElement.getAttribute('data-theme'), dark: document.documentElement.classList.contains('dark'),
        route: document.querySelector('main[data-route-view]').className }));
      const light = await read();
      assert.deepEqual([light.theme, light.dark], ['light', false]);
      assert.match(light.route, /\broute-enter\b/);
      await page.getByRole('button', { name: 'Switch to dark mode' }).click();
      await page.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'dark', null, { timeout: 5000 });
      assert.equal((await read()).dark, true);
      assert.deepEqual(ui.pageErrors, []);
    } finally { await ui.close(); }
  });
}

const PHASE_OF = { '#/start': 'Start', '#/monitor/42': 'Monitor', '#/review/42': 'Review', '#/build/42': 'Build', '#/run': 'Run' };

for (const [hash, phase] of Object.entries(PHASE_OF)) {
  test(`REQ-508 ${hash}: the header stepper marks exactly the ${phase} phase as current`, async () => {
    const ui = await openUi('app', KNOWN, hash, { mount });
    try {
      const { page } = ui;
      await page.locator('main[data-route-view]').waitFor({ timeout: 20000 });
      await idle(page);
      const current = page.locator('header nav button[aria-current="page"]');
      assert.equal(await current.count(), 1);
      assert.match(await current.innerText(), new RegExp(`\\b${phase}\\b`));
    } finally { await ui.close(); }
  });
}

const stepperOf = (root) => root.locator('ol[data-wizard-stepper][aria-label="Steps"]');

test('REQ-508 the Implement wizard renders the shared stepper', async () => {
  const ui = await openUi('wizard', { me: ME }, '');
  try {
    await stepperOf(ui.page.locator('[data-wizard-header]')).first().waitFor({ timeout: 15000 });
    assert.ok(await ui.page.locator('[data-wizard-header] ol[data-wizard-stepper] li[aria-current="step"]').count() >= 1);
  } finally { await ui.close(); }
});

test('REQ-508 D-C178-8 the Calculate value wizard renders the shared stepper, horizontal at the top', async () => {
  const { ui, card, page } = await openCard(mountReq507());
  try {
    const dialog = await openWizard(page, card);
    await stepperOf(dialog).first().waitFor({ timeout: 15000 });
    assert.equal(await stepperOf(dialog).first().getAttribute('data-wizard-stepper-layout'), 'horizontal');
  } finally { await ui.close(); }
});

test('REQ-508 the Strategy Docs wizard renders the shared stepper', async () => {
  const { ui, page, row } = await openReview();
  try {
    await row('N01-U02').getByRole('checkbox').first().check();
    await page.getByRole('toolbar', { name: 'Actions for the selected use cases' }).getByRole('button', { name: /^Strategy Docs for 1/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Strategy Docs' });
    await stepperOf(dialog).first().waitFor({ timeout: 15000 });
    assert.ok(await dialog.locator('ol[data-wizard-stepper] li[data-docs-step]').count() >= 1);
  } finally { await ui.close(); }
});
