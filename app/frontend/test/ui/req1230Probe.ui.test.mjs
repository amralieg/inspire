// REQ-1230: hiddenUnderFooter must not flag text that shares no columns with the pinned footer (a side rail), and must still flag text under it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';

const PROBE = fs.readFileSync(new URL('./support/uiFlowProbe.js', import.meta.url), 'utf8');
const NO_HORIZONTAL = PROBE.replace(' && r.left < fr.right && r.right > fr.left', '');
let browser;
test.after(async () => { if (browser) await browser.close(); });
const run = async (probe, html) => {
  if (!browser) browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  try {
    await page.setContent(`<!doctype html><meta charset=utf-8><body style="margin:0;font:16px/24px sans-serif">${html}</body>`);
    return JSON.parse(await page.evaluate(probe));
  } finally { await page.close(); }
};
const page = (left) => `<p style="position:fixed;top:620px;left:${left}px;margin:0;height:40px;width:150px">Rail text</p>
  <footer style="position:fixed;bottom:0;left:0;width:300px;height:60px"><button data-variant="primary" style="width:100px;height:40px">Next</button></footer>`;

test('REQ-1230 must-fail: without the horizontal-overlap test a side-rail text is wrongly flagged', async () => {
  assert.ok(NO_HORIZONTAL !== PROBE, 'the planted copy differs from the real probe');
  assert.deepEqual((await run(NO_HORIZONTAL, page(500))).hiddenUnderFooter, ['Rail text']);
});

test('REQ-1230 must-keep: a side-rail text is not flagged, text sharing columns with the footer still is', async () => {
  assert.deepEqual((await run(PROBE, page(500))).hiddenUnderFooter, []);
  assert.deepEqual((await run(PROBE, page(100))).hiddenUnderFooter, ['Rail text']);
});
