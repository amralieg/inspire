// Probe (wk49r3, REQ-250/251): record the served asset hash of the installed App and list the sessions it already holds, read-only.
// Usage: probe_wk49r3.mjs wk49r3 [-- --database cat.schema --warehouse ID]
import { args, launch, openContext, settle, results, APP, currentToken } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'probe-wk49r3' });
const get = async (p) => { const r = await fetch(APP + p, { headers: { Authorization: `Bearer ${currentToken()}` } }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { status: r.status, text: t, json: j }; };
const home = await get('/');
const assets = home.text.match(/assets\/[\w.-]+\.(?:js|css)/g) || [];
const d = await get('/api/defaults');
const qs = new URLSearchParams({ inspire_database: a.database || '', warehouse_id: a.warehouse || '' }).toString();
const s = await get(`/api/inspire/sessions?${qs}`);
res.meta = { homeStatus: home.status, assets, defaultsStatus: d.status, agentVersion: d.json && d.json.agentVersion, sessionsStatus: s.status,
  sessions: ((s.json && s.json.sessions) || []).slice(0, 40).map((x) => ({ id: x.session_id, name: String(x.business_name || x.name || '').slice(0, 60), state: x.status || x.state })), sessionsHead: s.json ? '' : s.text.slice(0, 300) };
const browser = await launch();
for (const vp of ['desktop', 'laptop']) {
  const { page } = await openContext(browser, { viewport: vp, theme: 'light' });
  await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  const served = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.src || e.href).filter((u) => /assets\//.test(u)));
  res.meta[`served_${vp}`] = served.map((u) => u.split('/assets/')[1]);
  await page.screenshot({ path: `${a.out}/shots/wk49r3_home_${vp}.png` }).catch(() => {});
}
res.save();
console.log(JSON.stringify(res.meta).slice(0, 3000));
await browser.close();
