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

const BRAND = 'Databricks Inspire Use Case Hub';
const TITLE = 'Passenger profiles that may belong to the same person';

for (const width of [1280, 1440]) {
  for (const genie of [false, true]) {
    test(`REQ-111: at ${width}px with Genie ${genie ? 'open' : 'closed'}, the brand sits left, the use case title in the middle and Genie on the right of one line`, async () => {
      const { page, context, seen } = await openApp(browser, served.base, appInfo({ title: BRAND }, 1, { title: TITLE }), { width, height: 800 });
      try {
        await page.locator('[data-switcher] .switch-t b').waitFor({ timeout: 20000 });
        if (genie) {
          await page.locator('[data-mode="genie"]').click();
          await page.locator('[data-genie-full]').waitFor({ timeout: 20000 });
        }
        await resizeTo(page, width, 800);
        const m = await page.evaluate(() => {
          const box = (sel) => { const b = document.querySelector(sel).getBoundingClientRect(); return { l: b.left, r: b.right, c: (b.left + b.right) / 2, m: (b.top + b.bottom) / 2 }; };
          const header = document.querySelector('header.top').getBoundingClientRect();
          return {
            brandText: document.querySelector('header.top > .mark .mark-t b').innerText,
            brand: box('header.top > .mark'),
            title: box('header.top [data-switcher] .switch-t b'),
            genie: box('header.top [data-mode="genie"]'),
            header: { l: header.left, r: header.right, c: (header.left + header.right) / 2 },
            overflowX: document.documentElement.scrollWidth > window.innerWidth,
          };
        });
        assert.equal(m.brandText, BRAND, 'the brand names the App');
        assert.ok(m.brand.r <= m.title.l, `the brand ends (${m.brand.r}) before the title starts (${m.title.l})`);
        assert.ok(m.title.r <= m.genie.l, `the title ends (${m.title.r}) before the Genie button starts (${m.genie.l})`);
        assert.ok(m.brand.c < m.header.c && m.genie.c > m.header.c, 'the brand is left of the middle and Genie right of it');
        assert.ok(Math.abs(m.title.c - m.header.c) <= m.header.r * 0.05, `the title centre ${m.title.c} is in the middle of the header ${m.header.c}`);
        assert.ok(Math.abs(m.brand.m - m.title.m) < 8 && Math.abs(m.title.m - m.genie.m) < 8, 'brand, title and Genie sit on one line');
        assert.equal(m.overflowX, false, 'the header does not push the page sideways');
        assert.deepEqual(seen.errors, []);
      } finally {
        await context.close();
      }
    });
  }
}
