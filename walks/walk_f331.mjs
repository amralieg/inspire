// REQ-331 walk: on a generated use-case App rebuilt from this build through the MVP flow, the Grouping the person chose is the Grouping shown
// (never swapped for Global grouping) and the page lists more than one group.
// Usage (from app/agent/agent/app_shell/web, playwright installed):
//   APP_URL=<app url> BUILD_HASH=<index-xxxx hash of the build> GROUPING=<chosen grouping column> PAGE_PATH='/#/<page id>' node walks/walk_f331.mjs
// APP_URL must be an existing generated App (never create an App).
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
const { APP_URL, BUILD_HASH, GROUPING, PAGE_PATH = '/', OUT = 'walks/f331' } = process.env;
if (!APP_URL || !BUILD_HASH || !GROUPING) { console.error('APP_URL, BUILD_HASH and GROUPING are required'); process.exit(2); }
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const rows = [];
for (const [w, h] of [[1440, 900], [1280, 800]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage(); const errors = []; const bad = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('response', (r) => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
  await page.goto(APP_URL + PAGE_PATH, { waitUntil: 'networkidle', timeout: 90000 });
  const served = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.getAttribute('src')).join(' '));
  await page.getByRole('link', { name: /^Runs?$/ }).or(page.getByRole('tab', { name: /^Runs?$/ })).first().click().catch(() => {});
  await page.waitForTimeout(3000);
  const text = await page.locator('body').innerText();
  const showsChosen = text.toLowerCase().includes(GROUPING.toLowerCase());
  const oneGroup = /\b1 group\b|\bone group\b|global grouping/i.test(text);
  await page.screenshot({ path: `${OUT}/f331_${w}x${h}.png`, fullPage: true });
  rows.push({ viewport: `${w}x${h}`, hashMatches: served.includes(BUILD_HASH), consoleErrors: errors.length, http4xx5xx: bad.length, showsChosenGrouping: showsChosen, swappedToOneGroup: oneGroup });
  await ctx.close();
}
await browser.close();
writeFileSync(`${OUT}/rows.json`, JSON.stringify(rows, null, 1));
const ok = rows.every((r) => r.hashMatches && !r.consoleErrors && !r.http4xx5xx && r.showsChosenGrouping && !r.swappedToOneGroup);
console.log(JSON.stringify(rows), ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1);
