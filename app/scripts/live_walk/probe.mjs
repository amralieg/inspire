import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const res = results(a.out, { walk: 'probe' });
const browser = await launch();
const { context, page, log } = await openContext(browser, { viewport: 'desktop' });
const row = { id: a.id || 'probe' };
const d = await page.request.get(APP + '/api/defaults'); row.defaultsStatus = d.status();
try { const j = await d.json(); row.defaults = { envSkipsSetupWizard: j.envSkipsSetupWizard, agentVersion: j.agentVersion, inspireDatabase: j.inspireDatabase }; row.keys = Object.keys(j).slice(0, 60); } catch (e) { row.defaultsBody = (await d.text()).slice(0, 200); }
const r = await page.goto(APP + '/', { waitUntil: 'domcontentloaded' }); row.status = r.status(); await settle(page, 2000);
row.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.getAttribute('src') || e.getAttribute('href')).filter((s) => /assets\//.test(s)));
row.title = await page.title(); row.url = page.url().slice(0, 120);
await page.screenshot({ path: `${a.out}/shots/${a.id || 'probe'}.png` });
Object.assign(row, log); res.rows.push(row); console.log(JSON.stringify(row)); res.save(); await browser.close();
