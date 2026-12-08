import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { DECIDE, appInfo, openApp, serveDist } from './harness.mjs';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(process.env.INSPIRE_CHROME ? { executablePath: process.env.INSPIRE_CHROME } : {}); });
after(async () => { await browser?.close(); served?.close(); });

const STILL = (p) => p.emulateMedia({ reducedMotion: 'reduce' });
const DASH = '#/n01_u05/dashboard';

// REQ-055: the header does not wrap at 1280px: one line, whatever the brand and page title.
const LONG = 'Which products lose the most margin to discounts across every region and channel';
for (const [name, brand] of [['a short brand', 'Pricing desk'], ['a long brand', 'Regional discount and margin recovery desk for every channel and product line']]) {
  test(`REQ-055 the header stays on one line at 1280px with ${name}`, async () => {
    const { page, context, seen } = await openApp(browser, served.base, appInfo({ ...DECIDE, title: brand }, 1, { title: LONG }), { width: 1280, height: 800, watch: STILL, hash: DASH });
    const top = await page.evaluate(() => {
      const bar = document.querySelector('header.top');
      const rows = [...bar.children].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0);
      return { height: bar.getBoundingClientRect().height, wrap: getComputedStyle(bar).flexWrap, spread: Math.max(...rows.map((r) => r.top + r.height / 2)) - Math.min(...rows.map((r) => r.top + r.height / 2)),
        sideways: document.documentElement.scrollWidth - innerWidth, count: rows.length };
    });
    assert.ok(top.count >= 3, 'the bar has its mark, switch and user menu');
    assert.equal(top.wrap, 'nowrap');
    assert.ok(top.height <= 72, `the header is ${top.height}px tall, so it wrapped`);
    assert.ok(top.spread <= 4, `the header items sit ${top.spread}px apart vertically, so they wrapped`);
    assert.ok(top.sideways <= 0, 'the page does not scroll sideways');
    assert.deepEqual(seen.errors, []);
    await context.close();
  });
}
