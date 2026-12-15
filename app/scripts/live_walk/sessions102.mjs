// Probe: defaults (wizard skipped), served asset names, and the session list with state, to find a Discover session that has use cases.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, APP, settle } from './walklib.mjs';
const a = args(); const browser = await launch(); const ctx = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const out = {};
await ctx.page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(ctx.page, 4000);
out.assets = await ctx.page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
const d = await ctx.page.request.get(APP + '/api/defaults'); out.defaultsStatus = d.status();
let dj = {}; try { const j = dj = JSON.parse(await d.text()); out.warehouseId = j.warehouseId; out.inspireDatabase = j.inspireDatabase; out.envSkipsSetupWizard = j.envSkipsSetupWizard; out.autoSetup = j.autoSetup; } catch (e) { out.defaultsErr = String(e).slice(0, 100); }
const s = await ctx.page.request.get(APP + '/api/inspire/sessions?inspire_database=' + encodeURIComponent(dj.inspireDatabase || '') + '&warehouse_id=' + encodeURIComponent(dj.warehouseId || '')); out.sessionsStatus = s.status();
try { const j = JSON.parse(await s.text()); const l = Array.isArray(j) ? j : (j.sessions || j.rows || []); out.sessionCount = l.length; out.keys = l[0] ? Object.keys(l[0]) : []; out.sessions = l.slice(0, 25).map((x) => Object.fromEntries(Object.entries(x).filter(([k, v]) => typeof v !== 'object' || v === null).map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 60) : v]))); } catch (e) { out.sessionsErr = String(e).slice(0, 100); }
writeFileSync(`${a.out}/sessions.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
await browser.close();
