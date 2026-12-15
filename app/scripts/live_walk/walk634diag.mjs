// REQ-634 R03/R04 diagnosis: which workspace-host calls fail for the walk SP when it opens the published dashboard link.
// Logs every workspace-host response (status + path), the "Show details" text, and direct API reads with the same bearer.
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { args, VIEWPORTS, settle } from './walklib.mjs';
const a = args(); const HOST = process.env.WALK_HOST; const TOKEN = process.env.WALK_TOKEN;
if (!a.dash || !HOST || !TOKEN) throw new Error('--dash, WALK_HOST and WALK_TOKEN required');
const H = new URL(HOST).host; const out = { calls: [], api: {}, details: '' };
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*', (route) => { const u = new URL(route.request().url()); route.continue(u.host === H ? { headers: { ...route.request().headers(), authorization: `Bearer ${TOKEN}` } } : {}); });
const page = await ctx.newPage(); page.setDefaultTimeout(20000);
page.on('response', (r) => { const u = new URL(r.url()); if (u.host === H) out.calls.push(`${r.request().method()} ${r.status()} ${u.pathname.slice(0, 90)}`); });
for (const p of [`/api/2.0/lakeview/dashboards/${a.dash}`, `/api/2.0/lakeview/dashboards/${a.dash}/published`, '/api/2.0/preview/scim/v2/Me']) {
  const r = await ctx.request.get(`${HOST}${p}`, { headers: { authorization: `Bearer ${TOKEN}` } }); out.api[p.replace(a.dash, '<id>')] = r.status();
}
await page.goto(`${HOST}/dashboardsv3/${a.dash}/published`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 10000);
await page.getByText('Show details').first().click().catch(() => {});
await page.waitForTimeout(1000);
out.details = (await page.locator('body').innerText().catch(() => '')).replace(TOKEN, '***').slice(0, 800);
await page.screenshot({ path: `${a.out}/shots/diag_details.png` }).catch(() => {});
await browser.close(); writeFileSync(`${a.out}/diag.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
