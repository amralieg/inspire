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

const layout = (page) => page.evaluate(() => {
  const top = document.querySelector('header.top');
  const brand = document.querySelector('header.top > .mark');
  const title = document.querySelector('header.top [data-switcher]');
  const ask = document.querySelector('header.top [data-mode="genie"]');
  const r = (el) => el.getBoundingClientRect();
  const cs = getComputedStyle(top);
  const left = r(top).left + parseFloat(cs.paddingLeft);
  const right = r(top).right - parseFloat(cs.paddingRight);
  const mid = (el) => r(el).top + r(el).height / 2;
  return {
    offCentre: Math.abs((r(title).left + r(title).right) / 2 - (left + right) / 2),
    brandBeforeTitle: r(brand).right <= r(title).left + 1,
    titleBeforeAsk: r(title).right <= r(ask).left + 1,
    oneLine: Math.abs(mid(brand) - mid(title)) < 8 && Math.abs(mid(title) - mid(ask)) < 8,
  };
});

export const centred = (l) => l.offCentre <= 12 && l.brandBeforeTitle && l.titleBeforeAsk && l.oneLine;

test('must-fail: a title pushed next to the brand is caught', () => {
  assert.equal(centred({ offCentre: 230, brandBeforeTitle: true, titleBeforeAsk: true, oneLine: true }), false);
  assert.equal(centred({ offCentre: 2, brandBeforeTitle: true, titleBeforeAsk: false, oneLine: true }), false);
});

for (const width of [1280, 1440]) {
  for (const genie of [false, true]) {
    test(`REQ-111 at ${width}px with Ask Genie ${genie ? 'open' : 'closed'}: brand left, use case title centred, Ask Genie right, one line`, async () => {
      const { page, context, seen } = await openApp(browser, served.base, appInfo({ title: BRAND }, 1, { title: TITLE }), { width, height: 800 });
      try {
        await page.locator('[data-switcher] .switch-t b').waitFor({ timeout: 20000 });
        if (genie) {
          await page.locator('[data-mode="genie"]').click();
          await page.locator('[data-genie-full]').waitFor({ timeout: 20000 });
        }
        await resizeTo(page, width, 800);
        const l = await layout(page);
        assert.ok(centred(l), JSON.stringify(l));
        assert.deepEqual(seen.errors, []);
      } finally {
        await context.close();
      }
    });
  }
}
