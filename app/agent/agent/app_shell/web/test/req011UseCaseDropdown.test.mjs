// REQ-011: a Use cases dropdown next to the user name switches to the other use cases of the same business.
// Real path: the built shell opens the switcher; it lists this App's use cases and the sibling Apps, and picking one switches.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { DECIDE, appInfo, openApp, serveDist } from './harness.mjs';
import { dashboardRoutes } from './exampleRoutes.mjs';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const SIBLINGS = [
  { use_case_id: 'N09-U01', name: 'Sibling desk', url: 'https://sibling.example.com/app' },
  { use_case_id: 'N09-U02', name: 'Second sibling', url: 'https://second.example.com/app' },
];

test('REQ-011: the Use cases dropdown lists the sibling use cases and each one links to its own App', async () => {
  const info = appInfo(DECIDE, 2, {}, 'examples/dashboard.json');
  const routes = { ...dashboardRoutes([]), app: ({ json }) => json(200, { ...info, siblings: SIBLINGS }) };
  const { page, seen, context } = await openApp(browser, served.base, info, { routes });
  await page.locator('[data-switcher]').waitFor();
  await page.locator('[data-switcher]').click();
  const rows = page.locator('[data-siblings] [data-sibling]');
  await rows.first().waitFor();
  assert.deepEqual(await rows.evaluateAll((els) => els.map((el) => el.getAttribute('data-sibling'))), ['N09-U01', 'N09-U02']);
  assert.equal(await page.locator('[data-sibling="N09-U02"]').getAttribute('href'), 'https://second.example.com/app', 'picking it switches to that App');
  assert.deepEqual(seen.errors, []);
  await context.close();
});

test('REQ-011: picking another use case of this App in the dropdown switches the page', async () => {
  const info = appInfo(DECIDE, 2, {}, 'examples/dashboard.json');
  const { page, seen, context } = await openApp(browser, served.base, info, { routes: dashboardRoutes([]) });
  await page.locator('[data-switcher]').waitFor();
  await page.locator('[data-switcher]').click();
  const cases = page.locator('[role="option"][data-case]');
  await cases.first().waitFor();
  assert.ok((await cases.count()) >= 2, 'the dropdown lists more than one use case');
  const other = page.locator('[role="option"][data-case][aria-selected="false"]').first();
  const id = await other.getAttribute('data-case');
  await other.click();
  await page.locator('[data-switcher]').click();
  assert.equal(await page.locator(`[role="option"][data-case="${id}"]`).getAttribute('aria-selected'), 'true', 'the picked use case is now the current one');
  assert.deepEqual(seen.errors, []);
  await context.close();
});
