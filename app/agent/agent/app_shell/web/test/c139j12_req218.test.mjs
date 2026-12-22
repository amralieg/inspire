import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, openApp, serveDist, TABLE } from './harness.mjs';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const namesStatus = (page) => page.evaluate(() => /could not fix/i.test(document.body.innerText));

test('REQ-218 must-fail: the probe flags a home that shows the Could not fix status', async () => {
  const page = await browser.newPage();
  await page.setContent('<main><h1>Home</h1><span class="status">Could not fix</span></main>');
  assert.equal(await namesStatus(page), true);
  await page.close();
});

test('REQ-218 must-keep: the real App home with no record set to Could not fix names no such status', async () => {
  const { page, seen, context } = await openApp(browser, served.base, appInfo({ business: 'Contoso Retail' }, 5, TABLE), { width: 1440 });
  try {
    await page.goto(`${served.base}#/n01_u05/dashboard`);
    await page.waitForFunction(() => document.querySelectorAll('.kpi-v').length > 0);
    assert.equal(await namesStatus(page), false);
    assert.deepEqual(seen.errors.filter((e) => !/favicon|Failed to load resource/.test(e)), []);
  } finally {
    await context.close();
  }
});
