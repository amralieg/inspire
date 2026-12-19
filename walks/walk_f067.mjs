// REQ-067 walk: on a generated use-case App with a money table, the Genie total equals the App's KPI total for the same filters.
// Usage (from app/agent/agent/app_shell/web, playwright installed):
//   APP_URL=<app url> BUILD_HASH=<index-xxxx hash of the build> PAGE_PATH='/#/<page id>' \
//   [GENIE_QUESTION='What is the total amount?'] node walks/walk_f067.mjs
// APP_URL must be an existing generated App rebuilt from this branch through the MVP flow (never create an App).
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
const { APP_URL, BUILD_HASH, PAGE_PATH = '/', OUT = 'walks/f067', GENIE_QUESTION = 'What is the total amount?' } = process.env;
if (!APP_URL || !BUILD_HASH) { console.error('APP_URL and BUILD_HASH are required'); process.exit(2); }
mkdirSync(OUT, { recursive: true });
const num = (s) => { const m = /-?\d[\d,]*(?:\.\d+)?\s*([KMB])?/i.exec(s || ''); if (!m) return null;
  const mult = { K: 1e3, M: 1e6, B: 1e9 }[(m[1] || '').toUpperCase()] || 1; return parseFloat(m[0].replace(/[,KMB\s]/gi, '')) * mult; };
const browser = await chromium.launch();
const rows = [];
for (const [w, h] of [[1440, 900], [1280, 800]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage(); const errors = []; const bad = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('response', (r) => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
  await page.goto(APP_URL + PAGE_PATH, { waitUntil: 'networkidle', timeout: 90000 });
  const served = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.getAttribute('src')).join(' '));
  const kpi = page.locator('[data-kpi-money], [data-kpi="money"], .kpi-money').first();
  const kpiText = (await kpi.count()) ? await kpi.innerText() : '';
  await page.screenshot({ path: `${OUT}/f067_kpi_${w}x${h}.png`, fullPage: true });
  const ask = page.getByRole('textbox', { name: /ask|genie|question/i }).first();
  let genieText = '';
  if (await ask.count()) {
    await ask.fill(GENIE_QUESTION); await ask.press('Enter');
    await page.waitForTimeout(60000);
    genieText = await page.locator('[data-genie-answer], .genie-answer').last().innerText().catch(() => '');
  }
  await page.screenshot({ path: `${OUT}/f067_genie_${w}x${h}.png`, fullPage: true });
  const k = num(kpiText), g = num(genieText);
  const parity = k !== null && g !== null && Math.abs(k - g) <= Math.max(1, Math.abs(k) * 0.005);
  rows.push({ viewport: `${w}x${h}`, hashMatches: served.includes(BUILD_HASH), consoleErrors: errors.length, http4xx5xx: bad.length, kpiText, genieText, parity });
  await ctx.close();
}
await browser.close();
writeFileSync(`${OUT}/rows.json`, JSON.stringify(rows, null, 1));
const ok = rows.every((r) => r.hashMatches && !r.consoleErrors && !r.http4xx5xx && r.parity);
console.log(JSON.stringify(rows), ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1);
