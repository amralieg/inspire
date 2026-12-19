// hw15r1 probe: served asset names, session list and per-session implement status (read only).
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, APP, settle } from './walklib.mjs';
const a = args(); const browser = await launch(); const ctx = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const out = {};
await ctx.page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(ctx.page, 4000);
out.assets = await ctx.page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
const g = async (p) => { const r = await ctx.page.request.get(APP + p); const t = await r.text(); return { s: r.status(), t: t.slice(0, 3000) }; };
out.defaults = await g('/api/defaults');
const q = 'inspire_database=c98_wk8_inst._inspire&warehouse_id=2023d0a3a188bd24';
out.sessions = await g('/api/inspire/sessions?' + q);
let list = []; try { const j = JSON.parse((await ctx.page.request.get(APP + '/api/inspire/sessions?' + q)).status() === 200 ? await (await ctx.page.request.get(APP + '/api/inspire/sessions?' + q)).text() : '[]'); list = Array.isArray(j) ? j : (j.sessions || j.rows || []); } catch {}
out.n = list.length; out.status = {};
for (const x of list.slice(0, 25)) { const id = x.session_id || x.id || x.run_id; if (!id) continue; const r = await ctx.page.request.get(APP + '/api/inspire/implement/history?' + q + '&session_id=' + id); out.status[id] = r.status() + ' ' + (await r.text()).slice(0, 700); }
writeFileSync(`${a.out}/probe.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out).slice(0, 6000));
await browser.close();
