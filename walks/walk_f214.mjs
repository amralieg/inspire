// REQ-214 walk: after the vibe "Add a bar chart of total <measure> by <dimension> for the last 30 days, and a filter on <dimension>",
// the scoreboard agrees with the served App: the chart that renders is not listed unmet, and a filter the App lacks is reported.
// Usage (from app/agent/agent/app_shell/web, playwright installed):
//   APP_URL=<app url> BUILD_HASH=<index-xxxx hash> PAGE_PATH='/#/<page id>' DIMENSION=franchise node walks/walk_f214.mjs -- (no args)
// APP_URL must be an existing generated App rebuilt from this branch through the MVP flow (never create an App).
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
const { APP_URL, BUILD_HASH, PAGE_PATH = '/', DIMENSION = 'franchise', OUT = 'walks/f214' } = process.env;
if (!APP_URL || !BUILD_HASH) { console.error('APP_URL and BUILD_HASH are required'); process.exit(2); }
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
  await page.waitForTimeout(3000);
  const chartDrawn = (await page.locator('svg, canvas').count()) > 0;
  const re = new RegExp(DIMENSION, 'i');
  const filterShown = (await page.locator('select, [role=combobox], [data-filter], .filter, .filters').filter({ hasText: re }).count()) > 0
    || (await page.getByLabel(re).count()) > 0;
  await page.screenshot({ path: `${OUT}/f214_${w}x${h}.png`, fullPage: true });
  const text = await page.locator('body').innerText();
  const unmetNamesChart = /unmet[^\n]*(bar chart|total)/i.test(text);
  rows.push({ viewport: `${w}x${h}`, hashMatches: served.includes(BUILD_HASH), consoleErrors: errors.length, http4xx5xx: bad.length,
    chartDrawn, filterShown, unmetNamesDrawnChart: chartDrawn && unmetNamesChart });
  await ctx.close();
}
await browser.close();
writeFileSync(`${OUT}/rows.json`, JSON.stringify(rows, null, 1));
const ok = rows.every((r) => r.hashMatches && !r.consoleErrors && !r.http4xx5xx && r.chartDrawn && r.filterShown && !r.unmetNamesDrawnChart);
console.log(JSON.stringify(rows), ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1);
