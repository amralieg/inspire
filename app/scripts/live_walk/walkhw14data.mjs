// hw14r1 data walk: for each --sessions id (comma list) read implement runs/status/money (REQ-067 money, REQ-101 failed build, REQ-133 publish)
// and shoot the review page at both viewports. Read-only; prints one DATA line per call and one ROW line per session x viewport.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const sessions = String(a.sessions || '').split(',').filter(Boolean);
const res = results(a.out, { walk: 'hw14data' });
const get = (page, path) => page.evaluate(async (p) => { const r = await fetch(p, { credentials: 'include' }); const t = await r.text(); return { status: r.status, text: t.slice(0, 3500) }; }, path);
const browser = await launch();
let red = 0;
for (const vp of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport: vp, theme: 'light' });
  const m = mark(log);
  await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 3000);
  const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
  console.log(`ASSETS ${vp} ${assets.join(',')}`);
  const d = JSON.parse((await get(page, '/api/defaults')).text);
  const base = `inspire_database=${encodeURIComponent(d.inspireDatabase)}&warehouse_id=${encodeURIComponent(d.warehouseId)}`;
  for (const s of sessions) {
    // Page first: its own console errors and bad responses are the verdict; the data reads below are probes and never count against the page.
    await page.goto(`${APP}/#/review/${s}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    const own = since(log, m);
    const id = `rev_${s}_${vp}`;
    await page.screenshot({ path: `${a.out}/shots/${id}.png` }).catch(() => {});
    const txt = (await page.innerText('body').catch(() => '')).replace(/\s+/g, ' ');
    console.log(`TEXT ${id} ${txt.slice(0, 700)}`);
    const ok = !(own.consoleErrors || []).length && !(own.badResponses || []).length; if (!ok) red++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${id} console=${(own.consoleErrors || []).length} bad=${(own.badResponses || []).join(',')}`);
    res.rows.push({ id, viewport: vp, shot: `shots/${id}.png`, ...own });
    if (vp !== 'desktop') continue;
    const ucs = await get(page, `/api/inspire/usecases?${base}&session_id=${s}&limit=3`);
    console.log(`DATA ${s} usecases ${ucs.status} ${ucs.text.replace(/\s+/g, ' ').slice(0, 600)}`);
    let uc = ''; try { const j = JSON.parse(ucs.text); const l = j.use_cases || j.usecases || j.rows || (Array.isArray(j) ? j : []); uc = l[0] && (l[0].use_case_id || l[0].id) || ''; } catch { /* data probe only */ }
    for (const p of ['status', 'money', 'history']) {
      const r = await get(page, `/api/inspire/implement/${p}?${base}&session_id=${s}&use_case_id=${encodeURIComponent(uc)}`);
      console.log(`DATA ${s} ${p} uc=${uc} ${r.status} ${r.text.replace(/\s+/g, ' ')}`);
    }
  }
  await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
