// Probe: setup wizard skipped (/api/defaults), served asset hash. Optional --session: GET value/answers.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, APP, settle } from './walklib.mjs';
const a = args(); const browser = await launch(); const ctx = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const out = {};
await ctx.page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(ctx.page, 4000);
out.assets = await ctx.page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
out.url = ctx.page.url().replace(APP, '');
const d = await ctx.page.request.get(APP + '/api/defaults'); out.defaultsStatus = d.status();
const t = await d.text(); try { const j = JSON.parse(t); out.defaults = Object.fromEntries(Object.entries(j).filter(([k, v]) => typeof v !== 'object').map(([k, v]) => [k, /token|secret/i.test(k) ? '***' : v])); out.defaultsKeys = Object.keys(j); } catch { out.defaultsBody = t.slice(0, 200); }
writeFileSync(`${a.out}/probe.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
await browser.close();
