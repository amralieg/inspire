import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, openApp, resizeTo, serveDist } from './harness.mjs';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const BRAND = 'Databricks Inspire Use Case Hub';
const TITLE = 'Passenger profiles that may belong to the same person';

const measure = () => {
  const box = (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { left: r.left, right: r.right, mid: (r.top + r.bottom) / 2 }; };
  return { brand: box('header.top > .mark'), title: box('header.top > [data-switcher]'), genie: box('header.top > [data-mode-switch]'),
    brandText: document.querySelector('header.top > .mark .mark-t b').innerText, genieOpen: !!document.querySelector('[data-genie-full]') };
};

for (const width of [1280, 1440]) {
  for (const open of [false, true]) {
    test(`REQ-111 at ${width}px with Genie ${open ? 'open' : 'closed'}: brand left, use case title centred between it and Genie, one line`, async () => {
      const { page, context } = await openApp(browser, served.base, appInfo({ title: BRAND }, 1, { title: TITLE }), { width, height: 800, genie: open ? 'open' : 'closed' });
      try {
        await page.locator('[data-switcher] .switch-t b').waitFor({ timeout: 20000 });
        if (open) { await page.locator('[data-mode="genie"]').click(); await page.locator('[data-genie-full]').waitFor({ timeout: 20000 }); }
        await resizeTo(page, width, 800);
        const m = await page.evaluate(measure);
        assert.equal(m.genieOpen, open);
        assert.equal(m.brandText, BRAND, 'the brand is shown in full at the left');
        assert.ok(m.brand.right <= m.title.left && m.title.right <= m.genie.left, `brand, title and Genie run left to right: ${JSON.stringify(m)}`);
        assert.ok(Math.abs(m.brand.mid - m.title.mid) <= 2 && Math.abs(m.genie.mid - m.title.mid) <= 2, `one line: ${JSON.stringify(m)}`);
        const before = m.title.left - m.brand.right;
        const after = m.genie.left - m.title.right;
        assert.ok(Math.abs(before - after) <= 2, `the title sits in the middle: ${Math.round(before)}px after the brand, ${Math.round(after)}px before Genie`);
      } finally {
        await context.close();
      }
    });
  }
}
