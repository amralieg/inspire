import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';

const PROBE = fs.readFileSync(new URL('./support/uiFlowProbe.js', import.meta.url), 'utf8');
const BROKEN = PROBE.replace(' && r.left < fr.right && r.right > fr.left', '');
let browser;
test.after(async () => { if (browser) await browser.close(); });
const run = async (probe, html) => {
  if (!browser) browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  try {
    await page.setContent(`<!doctype html><meta charset=utf-8><body style="margin:0;font:16px/24px sans-serif">${html}</body>`);
    return JSON.parse(await page.evaluate(probe)).hiddenUnderFooter;
  } finally { await page.close(); }
};
const page = (left) => `<p style="position:absolute;top:620px;left:${left}px;margin:0;height:40px">Side text</p>
  <footer style="position:fixed;bottom:0;left:0;width:300px;height:60px"><button data-variant="primary" style="width:100px;height:40px">Next</button></footer>`;

test('REQ-1230 a footer that shares no columns with the text does not flag it', async () => {
  assert.notEqual(BROKEN, PROBE, 'the planted copy differs from the real probe');
  assert.deepEqual(await run(BROKEN, page(500)), ['Side text'], 'planted: without the column test the false positive appears');
  assert.deepEqual(await run(PROBE, page(500)), []);
});

test('REQ-1230 a footer over text in the same columns still flags it', async () => {
  assert.deepEqual(await run(PROBE, page(20)), ['Side text']);
});
