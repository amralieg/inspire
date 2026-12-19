// REQ-199 walk: a generated use-case App rebuilt in place with the vibe "Use Global grouping: fit one model for all groups"
// shows the global grouping ("Data groups: all records as one group"), not the first build's grouping default.
// Usage (from app/agent/agent/app_shell/web, playwright installed):
//   APP_URL=<app url> BUILD_HASH=<index-xxxx hash of the build> PAGE_PATH='/#/<page id>' PLANNED_GROUPING=paymentMethod node walks/walk_f199.mjs
// APP_URL must be an EXISTING generated App rebuilt from this build through the MVP flow with the vibe applied (never create an App).
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
const { APP_URL, BUILD_HASH, PAGE_PATH = '/', PLANNED_GROUPING = 'paymentMethod', OUT = 'walks/f199' } = process.env;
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
  await page.waitForTimeout(3000);
  const served = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.getAttribute('src')).join(' '));
  const text = await page.locator('body').innerText();
  const global = /Data groups: all records as one group/i.test(text);
  const plannedShown = new RegExp(`Data groups:[^\\n]*by[^\\n]*${PLANNED_GROUPING}`, 'i').test(text);
  await page.screenshot({ path: `${OUT}/REQ-199_${w}x${h}.png`, fullPage: true });
  rows.push({ viewport: `${w}x${h}`, hashMatches: served.includes(BUILD_HASH), consoleErrors: errors.length, http4xx5xx: bad.length, globalGroupingShown: global, plannedGroupingShown: plannedShown });
  await ctx.close();
}
await browser.close();
writeFileSync(`${OUT}/rows.json`, JSON.stringify(rows, null, 1));
const ok = rows.every((r) => r.hashMatches && !r.consoleErrors && !r.http4xx5xx && r.globalGroupingShown && !r.plannedGroupingShown);
console.log(JSON.stringify(rows), ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1);
