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

const TITLE = 'Duplicate Account Reuse Monitor';

const measure = (title) => {
  const words = new Set(title.split(' '));
  const out = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    if (!node.textContent.includes(title) || !node.parentElement.getClientRects().length) continue;
    const text = node.textContent;
    let at = 0;
    const broken = [];
    for (const word of text.split(/(\s+)/)) {
      if (words.has(word)) {
        const r = document.createRange();
        r.setStart(node, at);
        r.setEnd(node, at + word.length);
        if (new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size > 1) broken.push(word);
      }
      at += word.length;
    }
    const el = node.parentElement;
    out.push({ where: `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`, width: Math.round(el.getBoundingClientRect().width), broken });
  }
  return out;
};

for (const width of [1280, 1440, 1920]) {
  for (const open of [true, false]) {
    test(`REQ-168: at ${width}px with Ask ${open ? 'open' : 'closed'}, no word of the page title is split across lines`, async () => {
      const { page, context } = await openApp(browser, served.base, appInfo({ title: TITLE }, 1, { title: TITLE }), { width, height: 900, genie: open ? 'open' : 'closed' });
      try {
        await page.locator('[data-switcher] .switch-t b').waitFor({ timeout: 20000 });
        if (open) { await page.locator('[data-mode="genie"]').click(); await page.locator('[data-genie-full]').waitFor({ timeout: 20000 }); }
        await resizeTo(page, width, 900);
        const shown = await page.evaluate(measure, TITLE);
        assert.ok(shown.length > 0, 'the title is shown somewhere on the page');
        for (const m of shown) assert.deepEqual(m.broken, [], `${m.where} (${m.width}px wide) splits these words across lines: ${JSON.stringify(m.broken)}`);
      } finally {
        await context.close();
      }
    });
  }
}

test('REQ-168 must-fail: a title squeezed into a one-letter column is caught as split', async () => {
  const { page, context } = await openApp(browser, served.base, appInfo({ title: TITLE }, 1, { title: TITLE }), { width: 1440, height: 900 });
  try {
    await page.locator('.ph h1').waitFor({ timeout: 20000 });
    await page.evaluate(() => Object.assign(document.querySelector('.ph h1').style, { flex: '0 0 1ch', minWidth: '0', maxWidth: '1ch', overflowWrap: 'anywhere' }));
    const shown = await page.evaluate(measure, TITLE);
    const heading = shown.find((m) => m.where.startsWith('h1'));
    assert.deepEqual(heading?.broken, TITLE.split(' '));
  } finally {
    await context.close();
  }
});
