// Dry-run support for the one-row walks: drives spec.expect() on a local fixture page (no App, no network). Playwright comes from app/frontend.
process.env.WALK_VISIBLE_MS = '800'; // fixtures are static: a missing element fails fast
import { createRequire } from 'node:module';
const { chromium } = createRequire(new URL('../../../frontend/package.json', import.meta.url))('playwright');
let browser;
export async function expectOn(spec, html, a = {}, viewport = { width: 1440, height: 900 }) {
  if (!browser) {
    browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
    const warm = await (await browser.newContext({ viewport })).newPage();
    await warm.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await warm.close();
  }
  const page = await (await browser.newContext({ viewport })).newPage();
  page.setDefaultTimeout(1500);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24"/></svg>';
  await page.route('http://fixture.test/**', (r) => (r.request().url().includes('favicon.svg') ? r.fulfill({ contentType: 'image/svg+xml', body: svg }) : r.fulfill({ contentType: 'text/html', body: `<!doctype html><html><head><link rel="icon" href="/favicon.svg"></head><body>${html}</body></html>` })));
  await page.goto('http://fixture.test/');
  try { return await spec.expect(page, a); } finally { await page.close(); }
}
export const launch = async () => (browser ||= await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] }));
export const closeBrowser = () => browser?.close();
// Every spec: fixture page that satisfies it passes with no failures; each broken variant yields at least one failure.
export function dryRunSuite(test, assert, spec, good, bads, a = {}) {
  test.after(closeBrowser);
  test(`${spec.id}: must-pass fixture has no failures`, async () => { assert.deepEqual(await expectOn(spec, good, { ...a }), []); });
  test(`${spec.id}: must-pass at 1280x800`, async () => { assert.deepEqual(await expectOn(spec, good, { ...a }, { width: 1280, height: 800 }), []); });
  for (const [name, html, extra] of bads) test(`${spec.id}: must-fail when ${name}`, async () => { assert.ok((await expectOn(spec, html, { ...a, ...(extra || {}) })).length > 0); });
  test(`${spec.id}: declares route and required args`, () => { assert.equal(typeof spec.route(a), 'string'); assert.ok(Array.isArray(spec.needs)); });
}
// Console errors and page errors a fixture page raises, in the shape walklib's openContext records them.
export async function logOn(html) {
  browser ||= await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await (await browser.newContext()).newPage();
  const log = { consoleErrors: [], pageErrors: [], badResponses: [] };
  page.on('console', (m) => { if (m.type() === 'error') log.consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => log.pageErrors.push(e.message));
  await page.setContent(html);
  await page.waitForTimeout(100);
  await page.close();
  return log;
}
