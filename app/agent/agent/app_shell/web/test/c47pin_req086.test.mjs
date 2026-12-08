import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { DECIDE, appInfo, openApp, serveDist } from './harness.mjs';
import { forecastRoutes } from './exampleRoutes.mjs';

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

test('REQ-086: a plan page shows its to-do count once, on the plan card, not also under What to do now', async () => {
  const info = appInfo(DECIDE, 1, {}, 'examples/forecast_cockpit.json');
  const { page, seen, context } = await openApp(browser, served.base, info, { routes: forecastRoutes([]) });
  await page.waitForFunction(() => document.querySelectorAll('[data-section] canvas').length >= 3);
  await page.locator('[data-section="at_risk_series"] [data-todo-count]').waitFor();
  const counts = await page.locator('[data-todo-count]').evaluateAll((nodes) => nodes.map((n) => ({ text: n.textContent, section: n.closest('[data-section]')?.dataset.section })));
  assert.deepEqual(counts, [{ text: '6 of 6 waiting for you', section: 'at_risk_series' }], 'the same count is not repeated under What to do now');
  assert.equal(await page.locator('[data-section="todo"] [data-todo-count]').count(), 0);
  assert.deepEqual(seen.errors, []);
  await context.close();
});
