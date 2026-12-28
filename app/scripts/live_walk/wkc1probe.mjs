// wkc1 probe: opens the Start page and dumps what a fresh installed App shows, so each Critical row can be judged. Writes probe.json and shots/probe_<viewport>.png.
import { writeFileSync, mkdirSync } from 'node:fs';
import * as lib from './walklib.mjs';
const a = lib.args();
mkdirSync(`${a.out}/shots`, { recursive: true });
const browser = await lib.launch();
const out = {};
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await lib.openContext(browser, { viewport });
  const api = async (p) => { const r = await page.request.get(lib.APP + p); let j = null; try { j = await r.json(); } catch { /* not json */ } return { status: r.status(), j }; };
  await page.goto(lib.APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await lib.settle(page, 6000);
  const d = await api('/api/defaults');
  const cats = await api('/api/catalogs');
  const sessions = await api('/api/inspire/sessions?inspire_database=' + encodeURIComponent((d.j || {}).inspireDatabase || '') + '&warehouse_id=' + ((d.j || {}).warehouseId || ''));
  out[viewport] = {
    url: page.url().replace(/\?.*/, ''), title: await page.title(),
    body: (await page.locator('body').innerText()).slice(0, 2500),
    buttons: await page.getByRole('button').allInnerTexts().then((l) => l.slice(0, 60)),
    links: await page.getByRole('link').allInnerTexts().then((l) => l.slice(0, 40)),
    defaults: { agentVersion: d.j?.agentVersion, canManage: d.j?.canManage, installerDataCatalogs: d.j?.installerDataCatalogs, modelAccess: d.j?.modelAccess, db: d.j?.inspireDatabase, build: d.j?.build, frontendBuild: d.j?.frontendBuild },
    catalogs: { status: cats.status, keys: Object.keys(cats.j || {}), n: (cats.j?.catalogs || []).length, names: (cats.j?.catalogs || []).map((c) => c.name || c).slice(0, 40), partial: (cats.j?.catalogs || []).filter((c) => c.partial).map((c) => c.name), permissions: (cats.j?.permissions || []).length, spGrants: cats.j?.spGrants },
    sessions: { status: sessions.status, n: (sessions.j?.sessions || []).length },
    log,
  };
  await page.screenshot({ path: `${a.out}/shots/probe_${viewport}.png` });
  await context.close();
}
await browser.close();
writeFileSync(`${a.out}/probe.json`, JSON.stringify(out, null, 1));
console.log('probe done');
