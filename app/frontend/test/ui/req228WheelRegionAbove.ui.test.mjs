import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import * as fixed from './wheelScroll.mjs';
import * as baseline from './wheelScrollBaseline.fixture.mjs';

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser?.close(); });

const ROWS = (n) => Array.from({ length: n }, (_, i) => `<div data-row="${i}" style="height:40px">row ${i}</div>`).join('');

const aboveViewportPage = (rows) => `<!doctype html><html><body style="margin:0;height:4000px">
<div style="padding:20px"><div id="region" style="max-height:480px;overflow-y:auto;width:300px">${ROWS(rows)}</div></div>
<script>
  const region = document.getElementById('region');
  region.addEventListener('scroll', () => { window.scrollTo(0, 1500); }, { once: true });
</script></body></html>`;

async function drive(helper, html) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    await page.setContent(html);
    await helper.wheelToEnd(page, page.locator('#region'), page.locator('#region > [data-row]').last(), 'region above the viewport');
  } finally {
    await page.close();
  }
}

test('REQ-228: the frozen baseline fails when the page carries the region above the viewport after its first scroll', async () => {
  await assert.rejects(drive(baseline, aboveViewportPage(30)), /region above the viewport/);
});

test('REQ-228: the fixed helper re-aims at a region that was carried above the viewport and reaches its last row', async () => {
  await drive(fixed, aboveViewportPage(30));
});

test('REQ-228 must-exclude: a region that never overflows still fails under the fixed helper', async () => {
  await assert.rejects(drive(fixed, aboveViewportPage(3)), /does not overflow/);
});
