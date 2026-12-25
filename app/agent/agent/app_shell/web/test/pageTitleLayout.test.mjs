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
const LONG = 'Passenger profiles that may belong to the same person across every loyalty progr';

// The page title sits in the page header beside its freshness dot. The title must keep a readable width and
// the dot must wrap under it, never squeeze the title into a sliver of one letter per line.
// REQ-506: the side Ask Genie panel is gone (Genie is the full-height Genie mode), so there is no open/closed pair any more.
const measure = () => {
  const box = (el) => el.getBoundingClientRect();
  const h1 = document.querySelector('.pg-h h1');
  const tools = document.querySelector('.pg-h > [data-fresh-dot]');
  const b = box(h1);
  const t = box(tools);
  return {
    titleWidth: Math.round(b.width),
    titleLines: Math.round(b.height / parseFloat(getComputedStyle(h1).lineHeight)),
    toolsBelowTitle: t.top >= b.bottom - 1,
    toolsBesideTitle: t.left >= b.right - 1,
    sideGenie: document.querySelectorAll('aside.genie').length,
  };
};

for (const width of [1280, 1440, 1920]) {
  test(`at ${width}px the page title keeps a readable width and at most two lines`, async () => {
    const { page, context } = await openApp(browser, served.base, appInfo({ title: BRAND }, 1, { title: TITLE }), { width, height: 800, hash: '#/n01_u05/dashboard' });
    try {
      await page.locator('.pg-h h1').waitFor({ timeout: 20000 });
      await page.locator('.pg-h > [data-fresh-dot]').waitFor({ timeout: 20000 });
      await resizeTo(page, width, 800);
      const m = await page.evaluate(measure);
      assert.equal(m.sideGenie, 0, 'there is no side Genie panel to squeeze the title');
      assert.ok(m.titleWidth >= 260, `the title is ${m.titleWidth}px wide, it is squeezed into a narrow column`);
      assert.ok(m.titleLines <= 2, `the title wraps to ${m.titleLines} lines, one letter per line is the failure`);
      assert.ok(m.toolsBelowTitle || m.toolsBesideTitle, 'the freshness dot does not overlap the title');
    } finally {
      await context.close();
    }
  });
}

test('the longest title the App accepts (80 characters) keeps a readable width at 1440px', async () => {
  assert.equal(LONG.length, 80, `the test title has ${LONG.length} characters, the App accepts at most 80`);
  const { page, context } = await openApp(browser, served.base, appInfo({ title: BRAND }, 1, { title: LONG }), { width: 1440, height: 800, hash: '#/n01_u05/dashboard' });
  try {
    await page.locator('.pg-h h1').waitFor({ timeout: 20000 });
    await page.locator('.pg-h > [data-fresh-dot]').waitFor({ timeout: 20000 });
    await resizeTo(page, 1440, 800);
    const m = await page.evaluate(measure);
    assert.ok(m.titleWidth >= 260, `the title is ${m.titleWidth}px wide`);
    assert.ok(m.titleLines <= 3, `the 80-character title wraps to ${m.titleLines} lines`);
  } finally {
    await context.close();
  }
});

test('REQ-168: a 56-character title never wraps one letter per line at 1440px and no side Ask panel exists', async () => {
  const mid = 'Passenger profiles that may belong to the same person ok';
  const { page, context } = await openApp(browser, served.base, appInfo({ title: BRAND }, 1, { title: mid }), { width: 1440, height: 800, hash: '#/n01_u05/dashboard' });
  try {
    await page.locator('.pg-h h1').waitFor({ timeout: 20000 });
    await resizeTo(page, 1440, 800);
    const m = await page.evaluate(measure);
    assert.equal(m.sideGenie, 0);
    assert.ok(m.titleWidth >= 260, `the title is ${m.titleWidth}px wide`);
    assert.ok(m.titleLines <= 2, `the title wraps to ${m.titleLines} lines`);
  } finally {
    await context.close();
  }
});

for (const width of [1280, 1440, 1920]) {
  test(`REQ-168: at ${width}px a header tool row that nearly fills the title row wraps under the title instead of squeezing it to one letter per line`, async () => {
    const { page, context } = await openApp(browser, served.base, appInfo({ title: BRAND }, 1, { title: TITLE }), { width, height: 800, hash: '#/n01_u05/dashboard' });
    try {
      await page.locator('.pg-h h1').waitFor({ timeout: 20000 });
      await resizeTo(page, width, 800);
      const m = await page.evaluate(() => {
        const row = document.querySelector('.pg-h');
        const tools = document.createElement('div');
        tools.className = 'ph-tools';
        const filler = document.createElement('span');
        filler.style.cssText = `display:inline-block;height:20px;width:${row.clientWidth - 40}px`;
        tools.append(filler);
        row.append(tools);
        const h1 = row.querySelector('h1');
        const b = h1.getBoundingClientRect();
        return { titleWidth: Math.round(b.width), titleLines: Math.round(b.height / parseFloat(getComputedStyle(h1).lineHeight)), toolsBelow: tools.getBoundingClientRect().top >= b.bottom - 1 };
      });
      assert.ok(m.titleWidth >= 260, `the title is ${m.titleWidth}px wide beside the header tools, it is squeezed into a sliver`);
      assert.ok(m.titleLines <= 2, `the title wraps to ${m.titleLines} lines, one letter per line is the REQ-168 failure`);
      assert.ok(m.toolsBelow, 'the header tools wrap under the title');
    } finally {
      await context.close();
    }
  });
}
