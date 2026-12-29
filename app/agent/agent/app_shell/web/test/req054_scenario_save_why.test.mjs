import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, openApp, serveDist } from './harness.mjs';
import { EXAMPLES, scenarioRoutes } from './exampleRoutes.mjs';

let served;
let browser;

before(async () => {
  served = await serveDist();
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  served?.close();
});

const open = (routes) => openApp(browser, served.base, appInfo(EXAMPLES['scenario_lab.json'].settings, 1, {}, 'examples/scenario_lab.json'), { routes });

test('REQ-054: both Save the scenario buttons say what is missing as hover text, and the panel one also inline; naming removes the reason', async () => {
  const { page, context } = await open(scenarioRoutes([], []));
  await EXAMPLES['scenario_lab.json'].ready(page);
  const panel = page.getByRole('button', { name: 'Save the scenario' });
  assert.equal(await panel.isDisabled(), true);
  assert.equal(await panel.getAttribute('title'), 'Add a name to save.');
  assert.equal(await page.locator('[data-save-missing]').textContent(), 'Add a name to save.');
  await page.locator('[data-mode="screen"]').click();
  const form = page.locator('[data-scenario-save]');
  await form.waitFor({ timeout: 20000 });
  const save = form.locator('button[type="submit"]');
  assert.equal(await save.isDisabled(), true);
  assert.equal(await save.getAttribute('title'), 'Add a name to save.');
  await form.getByRole('textbox', { name: 'Name this scenario' }).fill('Price up 8%');
  assert.equal(await save.isDisabled(), false);
  assert.equal(await save.getAttribute('title'), null);
  await context.close();
});
