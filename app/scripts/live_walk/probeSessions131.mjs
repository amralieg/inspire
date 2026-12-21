// c131w12 read-only probe: lists the App's Discover sessions and implement runs (id, state) so a batch walk can pick finished ones. Writes sessions.json.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'probeSessions131' });
const browser = await launch();
const { context, page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 });
await settle(page, 3000);
const got = {};
for (const p of ['/api/inspire/sessions?inspire_database=amrali_semunity._inspire&warehouse_id=0ece1cdc84e98661']) {
  const r = await context.request.get(APP + p).catch((e) => ({ status: () => 0, text: async () => String(e) }));
  const t = await r.text().catch(() => '');
  got[p] = { status: r.status(), body: t.slice(0, 30000) };
}
writeFileSync(`${out}/sessions.json`, JSON.stringify(got, null, 1));
res.rows.push({ id: 'PROBE', rag: 'PASS', statuses: Object.fromEntries(Object.entries(got).map(([k, v]) => [k, v.status])) });
res.save(); await browser.close();
