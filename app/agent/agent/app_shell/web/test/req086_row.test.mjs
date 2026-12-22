import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { DECIDE, appInfo, openApp, serveDist } from './harness.mjs';
import { forecastRoutes } from './exampleRoutes.mjs';

// REQ-086 row guard: the plan page shows its to-do count once. Must-fail: a page where the count is also rendered under What to do now
// (planted into the real rendered page) fails the check. Must-keep: the real page passes it.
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

async function counts(page) {
  await page.waitForFunction(() => document.querySelectorAll('[data-section] canvas').length >= 3);
  await page.locator('[data-section="at_risk_series"] [data-todo-count]').waitFor();
  return page.locator('[data-todo-count]').evaluateAll((nodes) => nodes.map((n) => n.closest('[data-section]')?.dataset.section));
}

const opened = () => openApp(browser, served.base, appInfo(DECIDE, 1, {}, 'examples/forecast_cockpit.json'), { routes: forecastRoutes([]) });

test('REQ-086 must-fail: a duplicate count under What to do now is caught', async () => {
  const { page, context } = await opened();
  await counts(page);
  await page.evaluate(() => {
    const dup = document.querySelector('[data-section="at_risk_series"] [data-todo-count]').cloneNode(true);
    (document.querySelector('[data-section="todo"]') || document.body).appendChild(dup);
  });
  const found = await page.locator('[data-todo-count]').evaluateAll((nodes) => nodes.map((n) => n.closest('[data-section]')?.dataset.section || 'none'));
  assert.notDeepEqual(found, ['at_risk_series'], 'the planted duplicate must make the single-count check fail');
  assert.equal(found.length, 2);
  await context.close();
});

test('REQ-086 must-keep: the real plan page shows the count once, on the plan card', async () => {
  const { page, seen, context } = await opened();
  assert.deepEqual(await counts(page), ['at_risk_series']);
  assert.deepEqual(seen.errors, []);
  await context.close();
});
