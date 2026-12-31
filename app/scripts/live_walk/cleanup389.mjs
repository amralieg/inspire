// D-33 cleanup helper for REQ-389: deletes ONE named Discover session through the App's own DELETE /api/inspire/session, using the page's own session request parameters.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args();
const out = a.out, session = a.session;
if (!/^\d+$/.test(session || '')) throw new Error('--session numeric required');
const res = results(out, { walk: 'cleanup389', session });
const browser = await launch();
const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const r = { id: 'D33-delete-session', session };
let q = null;
page.on('request', (rq) => { const u = new URL(rq.url()); if (!q && u.searchParams.get('inspire_database') && u.searchParams.get('warehouse_id')) q = { db: u.searchParams.get('inspire_database'), wh: u.searchParams.get('warehouse_id') }; });
await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 8000);
if (!q) { r.rag = 'FAIL'; r.error = 'no inspire_database/warehouse_id seen in page requests'; }
else {
  const url = `${APP}/api/inspire/session?inspire_database=${encodeURIComponent(q.db)}&warehouse_id=${encodeURIComponent(q.wh)}&session_id=${session}`;
  const resp = await page.evaluate(async (u) => { const x = await fetch(u, { method: 'DELETE' }); return { status: x.status, body: (await x.text()).slice(0, 200) }; }, url);
  r.response = resp; r.rag = resp.status === 200 ? 'PASS' : 'FAIL';
}
res.rows.push(r); res.save();
await browser.close();
