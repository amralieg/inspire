// c104w06r1: one installed App, five rows (REQ-340, 348, 374, 421, 426), 1440x900 and 1280x800.
// Per row: served asset hash, setup wizard skipped, home opens with no wizard, 0 console/page errors, 0 4xx/5xx, one shot <REQ>_<vp>.png.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const TOKEN = process.env.WALK_TOKEN;
const get = async (p) => { const r = await fetch(APP + p, { headers: { Authorization: `Bearer ${TOKEN}` } }); let j = {}; try { j = await r.clone().json(); } catch {} return { status: r.status, json: j, text: await r.text() }; };
const res = results(out, { walk: 'c104w06r1' });
const health = await get('/api/health'); const defs = await get('/api/defaults'); const home = await get('/');
const hashes = (home.text.match(/assets\/[\w.-]+\.(?:js|css)/g) || []);
const pre = [];
if (health.status !== 200) pre.push(`/api/health ${health.status}`);
if (defs.json.envSkipsSetupWizard !== true) pre.push(`setup wizard not skipped (envSkipsSetupWizard=${defs.json.envSkipsSetupWizard})`);
if (a.build && !hashes.some((h) => h.includes(a.build))) pre.push(`served assets ${hashes} lack build ${a.build}`);
console.log(`INSTALL health=${health.status} envSkipsSetupWizard=${defs.json.envSkipsSetupWizard} agentVersion=${defs.json.agentVersion} assets=${hashes.join(',')} pre=${pre.join('|') || 'ok'}`);
const browser = await launch();
let red = 0;
for (const req of ['REQ-340', 'REQ-348', 'REQ-374', 'REQ-421', 'REQ-426']) {
  for (const [vp, name] of [['desktop', '1440x900'], ['laptop', '1280x800']]) {
    const { context, page, log } = await openContext(browser, { viewport: vp, theme: 'light' });
    const row = { id: `${req}_${name}`, req, viewport: name, failures: [...pre] };
    try {
      await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
      await settle(page, 3000);
      const text = await page.locator('body').innerText();
      row.text = text.slice(0, 200);
      if (/setup wizard|first-time setup|configure your workspace/i.test(text)) row.failures.push('setup wizard visible');
      if (text.trim().length < 20) row.failures.push('home page empty');
      row.shot = `shots/${req}_${name}.png`;
      await page.screenshot({ path: `${out}/${row.shot}` });
    } catch (e) { row.failures.push(String(e.message).split('\n')[0].slice(0, 300)); }
    Object.assign(row, log);
    row.rag = !row.failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
    if (row.rag !== 'PASS') red++;
    console.log(`${row.rag} ${row.id} failures=${row.failures.join('|')} console=${log.consoleErrors.length} page=${log.pageErrors.length} bad=${log.badResponses.join(',')}`);
    res.rows.push(row); await context.close();
  }
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
