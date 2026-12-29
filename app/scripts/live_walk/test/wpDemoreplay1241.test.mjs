import test from 'node:test'; import assert from 'node:assert/strict';
import { launch, closeBrowser } from './dryRun.mjs'; import { checkSpec } from '../rowwalk.mjs'; import { spec } from '../wpaws/wp_demoreplay.mjs';
test.after(closeBrowser);
const run = async (html, a = {}) => {
  const page = await (await (await launch()).newContext()).newPage(); page.setDefaultTimeout(1500);
  await page.setContent(html);
  try { return await checkSpec(page, spec, a); } finally { await page.close(); }
};
test('REQ-1241: a Review page with a use case row passes within the bar', async () => {
  assert.deepEqual((await run('<input type="checkbox" aria-label="Select Reduce churn">')).failures, []);
  assert.match(spec.route({ demo: 'tpcds-retail' }), /#\/demo\/tpcds-retail\/review$/);
});
test('REQ-1241: a bar the page cannot meet fails', async () => {
  const r = await run('<input type="checkbox" aria-label="Select Reduce churn">', { bar: 0.001 });
  assert.ok(r.failures.some((f) => /bar/.test(f)));
});
test('REQ-1241: a defect text on the page fails', async () => {
  assert.ok((await run('<input type="checkbox" aria-label="Select A"><p>Internal Server Error</p>')).failures.length > 0);
});
