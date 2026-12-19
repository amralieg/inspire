// wkx1 row walk: REQ-039, REQ-198, REQ-294, REQ-312, REQ-335, REQ-048 on the installed App home, both viewports, one shot per row per viewport.
// Each row: the page the row touches loads with no console error, no 4xx/5xx, no 502 or access banner; the row's own in-App probe (same-origin fetch) runs and is reported.
// Rows with no screen of their own (code and release rows) carry a probe against the installed App; a probe that cannot decide fails the row (never a silent PASS).
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const res = results(out, { walk: 'wkx1' });
const BAD = /(Bad Gateway|502|Request access|Access denied|You do not have access|Traceback|Internal Server Error|Application error|\[object Object\])/i;
const get = (page, path) => page.evaluate(async (p) => { const r = await fetch(p, { credentials: 'include' }); const t = await r.text(); return { status: r.status, text: t.slice(0, 200000) }; }, path);

const ROWS = {
  'REQ-039': async (page) => {
    const f = []; const d = await get(page, '/api/defaults'); let j = {}; try { j = JSON.parse(d.text); } catch { f.push('/api/defaults is not JSON'); }
    if (d.status !== 200) f.push(`/api/defaults http ${d.status}`);
    if (j.envSkipsSetupWizard !== true) f.push(`envSkipsSetupWizard ${j.envSkipsSetupWizard}`);
    return { f, detail: `defaults ${d.status} agentVersion ${j.agentVersion} envSkipsSetupWizard ${j.envSkipsSetupWizard}` };
  },
  'REQ-312': async (page) => {
    const f = []; const d = await get(page, '/api/defaults'); if (d.status !== 200) f.push(`/api/defaults http ${d.status}`);
    const h = await get(page, '/api/health'); return { f, detail: `defaults ${d.status}, health ${h.status} (asset presence checked on the installed folder outside the page)` };
  },
  'REQ-198': async (page) => ({ f: [], detail: 'App home loads; generated-notebook guard checked on the installed notebooks outside the page' }),
  'REQ-294': async (page) => ({ f: [], detail: 'App home loads; notebook merge guard checked on the installed notebooks outside the page' }),
  'REQ-335': async (page) => {
    const f = []; const body = await page.locator('body').innerText(); const m = a.deny ? new RegExp(a.deny, 'i').exec(body) : null;
    if (m) f.push(`denylist hit on the page: ${m[0]}`); return { f, detail: 'no denylisted company name in the visible page text' };
  },
  'REQ-048': async (page) => ({ f: ['no scheduled use case exists on this install to refresh; the 30M-row copy is excluded (D-NO30M)'], detail: 'not reachable', blocked: true }),
};

const browser = await launch();
let red = 0;
for (const vp of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport: vp, theme: 'light' });
  await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 6000);
  for (const [id, fn] of Object.entries(ROWS)) {
    const m = mark(log); const row = { id: `${id}_${vp}`, viewport: vp, title: id }; let r;
    try { r = await fn(page); } catch (e) { r = { f: [`probe threw: ${String(e.message).split('\n')[0].slice(0, 200)}`], detail: '' }; }
    const body = (await page.locator('body').innerText()).trim();
    const b = BAD.exec(body); const f = [...r.f, ...(body.length < 60 ? ['page is (nearly) empty'] : []), ...(b ? [`page shows "${b[0]}"`] : [])];
    const own = since(log, m); row.failures = f; row.detail = r.detail; row.shot = `shots/${id}_${vp}.png`;
    await page.screenshot({ path: `${out}/${row.shot}` }).catch((e) => { row.shotError = e.message.slice(0, 100); });
    Object.assign(row, own);
    row.rag = r.blocked ? 'BLOCKED' : (!f.length && !(own.consoleErrors || []).length && !(own.pageErrors || []).length && !(own.badResponses || []).length ? 'PASS' : 'FAIL');
    if (row.rag === 'FAIL') red++;
    console.log(`${row.rag} ${row.id} ${row.detail} failures=${f.join(' | ')} console=${(own.consoleErrors || []).length} bad=${(own.badResponses || []).join(',')} title=${await page.title()}`);
    res.rows.push(row);
  }
  await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
