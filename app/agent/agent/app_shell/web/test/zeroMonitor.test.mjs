import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { DECIDE, appInfo, openApp, serveDist } from './harness.mjs';
import { EXAMPLES } from './exampleRoutes.mjs';
import { NONE_FLAGGED } from '../src/zeroState.js';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const open = async (example, zero) => {
  const info = appInfo(DECIDE, 1, {}, example);
  const routes = EXAMPLES[example.split('/').pop()].routes();
  const inner = routes.page;
  routes.page = (ctx) => inner({ ...ctx, json: (code, body) => ctx.json(code, zero ? { ...body, zero_state: { rows_checked: 40 } } : body) });
  return openApp(browser, served.base, info, { width: 1280, height: 800, routes, hash: `#/${info.pages[0].id}/dashboard` });
};

test('D-147: a monitor_triage page with zero_state keeps its KPIs, records and sections and shows 0 flagged, not the none-found panel', async () => {
  const { page, context } = await open('examples/monitor_triage.json', true);
  await page.waitForSelector('[data-zero-flagged]', { timeout: 15000 });
  assert.equal(await page.locator('[data-zero-flagged]').innerText(), NONE_FLAGGED);
  assert.equal(await page.locator('[data-zero-state]').count(), 0, 'no none-found panel');
  assert.ok(await page.locator('[data-section="triage_queue"] tbody tr').count() > 0, 'the records stay');
  assert.ok(await page.locator('[data-section] canvas').count() >= 3, 'the charts stay');
  await context.close();
});

test('D-147: a page that is not monitor_triage with zero_state still shows the none-found panel', async () => {
  const { page, context } = await open('examples/dashboard.json', true);
  await page.waitForSelector('[data-zero-state]', { timeout: 15000 });
  assert.equal(await page.locator('[data-zero-flagged]').count(), 0);
  await context.close();
});
