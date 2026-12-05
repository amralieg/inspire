import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serveDist } from './harness.mjs';

test('probe secure context', async () => {
  const served = await serveDist();
  const out = [];
  const o = served.origin;
  const variants = {
    flag: { args: [`--unsafely-treat-insecure-origin-as-secure=${o}`] },
    flagNoPort: { args: [`--unsafely-treat-insecure-origin-as-secure=http://${new URL(o).hostname}`] },
    flagFeat: { args: [`--unsafely-treat-insecure-origin-as-secure=${o}`, '--disable-features=LocalNetworkAccessChecks'] },
    newHeadless: { channel: 'chromium', args: [`--unsafely-treat-insecure-origin-as-secure=${o}`] },
  };
  for (const [name, opts] of Object.entries(variants)) {
    try {
      const b = await chromium.launch(opts);
      const page = await (await b.newContext()).newPage();
      await page.goto(served.base);
      out.push(`${name}: ${await page.evaluate(() => `${window.isSecureContext} ${typeof navigator.clipboard}`)}`);
      await b.close();
    } catch (e) { out.push(`${name}: ERR ${e.message.slice(0, 150)}`); }
  }
  served.close();
  assert.fail(`PROBE ${out.join(' | ')}`);
});
