// hz14: served-hash and load check of an installed build at 1440x900 and 1280x800, plus a read-only probe of what the App already holds
// (sessions, use cases) so a row's surface can be chosen. No launch, no preview, no build, nothing created.
// Usage (through submit_walk.py): hz14probe.mjs hz14 -- --build ASSET_HASH [--database cat.schema --warehouse ID]
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const TOKEN = process.env.WALK_TOKEN || '';
const get = async (path) => { const r = await fetch(APP + path, { headers: { Authorization: `Bearer ${TOKEN}` } }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* html */ } return { status: r.status, text: t, json: j }; };
const q = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v)).toString();

const home = await get('/');
const served = [...new Set(home.text.match(/assets\/[\w.-]+\.(?:js|css)/g) || [])];
const health = await get('/api/health');
const defaults = await get('/api/defaults');
console.log(`PROBE served ${served.join(',')} health ${health.status} agentVersion ${defaults.json?.agentVersion}`);
const sessions = await get(`/api/inspire/sessions?${q({ inspire_database: a.database, warehouse_id: a.warehouse })}`);
console.log(`PROBE sessions ${sessions.status} ${sessions.text.replace(/\s+/g, ' ').slice(0, 600)}`);
writeFileSync(`${a.out}/probe.json`, JSON.stringify({ served, health: health.status, agentVersion: defaults.json?.agentVersion, sessions: sessions.json || sessions.text.slice(0, 2000) }, null, 1));

const res = results(a.out, { walk: 'hz14', title: 'served hash and load at both viewports' });
const browser = await launch();
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const m = mark(log); const failures = [];
  await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch((e) => failures.push(`goto: ${e.message.slice(0, 120)}`));
  await settle(page, 4000);
  const body = (await page.locator('body').innerText().catch(() => '')).trim();
  if (body.length < 50) failures.push('page is (nearly) empty');
  if (a.build && !served.some((x) => x.includes(String(a.build)))) failures.push(`served ${served.join(',')} lacks build ${a.build}`);
  const sc = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  if (!sc) failures.push('sideways scroll');
  const id = `hz14_${viewport}`;
  await page.screenshot({ path: `${a.out}/shots/${id}.png` });
  const seen = since(log, m);
  const rag = !failures.length && !seen.consoleErrors.length && !seen.pageErrors.length && !seen.badResponses.length ? 'PASS' : 'FAIL';
  if (rag !== 'PASS') red++;
  console.log(`${rag} ${id} failures=${failures.join(' | ')} console=${seen.consoleErrors.length} page=${seen.pageErrors.length} bad=${seen.badResponses.join(',')} text=${body.replace(/\s+/g, ' ').slice(0, 160)}`);
  res.rows.push({ id, viewport, failures, ...seen, rag });
  await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
