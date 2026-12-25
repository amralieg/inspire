import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, openApp, resizeTo, serveDist } from './harness.mjs';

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

const measure = () => {
  const h1 = document.querySelector('.ph h1');
  const b = h1.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(h1);
  const tops = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)));
  return { width: Math.round(b.width), lines: tops.size, sideAsk: document.querySelectorAll('aside.genie:not(.dock)').length };
};

for (const title of ['Suspicious Card Reuse Monitor', 'Passenger profiles that may belong to the same person']) {
  for (const width of [1280, 1440]) {
    test(`REQ-168: "${title}" at ${width}px with Ask open never wraps one letter per line`, async () => {
      const { page, context } = await openApp(browser, served.base, appInfo({ title: 'Databricks Inspire Use Case Hub' }, 1, { title }), { width, height: 800, genie: 'open', hash: '#/n01_u05/dashboard' });
      try {
        await page.locator('.ph h1').waitFor({ timeout: 20000 });
        if (await page.locator('.genie-btn').count()) await page.locator('aside.genie:not(.dock)').waitFor({ timeout: 20000 });
        await resizeTo(page, width, 800);
        const m = await page.evaluate(measure);
        assert.ok(m.width >= 260, `the title is ${m.width}px wide beside ${m.sideAsk} side Ask panel(s)`);
        assert.ok(m.lines <= 2, `the title wraps to ${m.lines} lines beside ${m.sideAsk} side Ask panel(s)`);
      } finally {
        await context.close();
      }
    });
  }
}
