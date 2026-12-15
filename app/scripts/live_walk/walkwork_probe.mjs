// walkwork1 probe: status and body head of /api/app on several MVP Apps (read only).
import * as lib from './walklib.mjs';
import { writeFileSync } from 'node:fs';
const a = lib.args();
const res = lib.results(a.out, { walk: 'walkwork_probe' });
const browser = await lib.launch();
const { context, page } = await lib.openContext(browser, { viewport: 'desktop' });
const out = {};
if (a.page) { await page.goto(`https://${a.hosts}${a.page}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(Number(a.wait) || 10000); out.page = { status: 200, body: (await page.locator('body').innerText()).slice(-Number(a.n || 4000)) }; }
for (const h of String(a.hosts || '').split(',').filter(Boolean)) {
  const r = await context.request.get(`https://${h}${a.path || '/api/app'}`, { timeout: 60000 }).catch((e) => ({ status: () => -1, text: async () => String(e.message) }));
  out[h] = { status: r.status(), body: (await r.text()).slice(0, Number(a.n) || 600) };
}
writeFileSync(`${a.out}/probe.json`, JSON.stringify(out, null, 1));
await browser.close(); res.save();
