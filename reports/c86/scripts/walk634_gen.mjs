// REQ-634 walk of a generated App (WALK_APP = its URL) at 1440x900 and 1280x800: open, every nav item, data shows, no console errors, no 4xx/5xx.
// With --dash ID [--alert ID --warehouse ID] it also walks the generated dashboard (UI shot, plus every dataset query through the API) and the alert.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const rows = []; const HOST = (process.env.WALK_HOST || '').replace(/\/$/, ''); const TOK = process.env.WALK_TOKEN;
const api = async (path, init = {}) => { const r = await fetch(HOST + path, { ...init, headers: { Authorization: `Bearer ${TOK}`, 'Content-Type': 'application/json' } }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* not json */ } return { status: r.status, j, t: t.slice(0, 300) }; };
const BAD = /\b(error|failed|exception|traceback|does not exist|undefined|NaN)\b/i;
// REQ-445 T-APP-03/04: the nav pass of T-APP-02 opens the Genie panel, which then covers the Screen; close it (Escape, then a Close button of a dialog or panel) and prove it is gone before reading rows.
const closeGenie = async (page) => {
  const panel = page.locator('[role=dialog]:visible, [aria-label*=Genie i]:visible, [data-genie-panel]:visible, aside:visible [class*=genie i]');
  for (let k = 0; k < 3 && (await panel.count()); k++) {
    await page.keyboard.press('Escape').catch(() => {}); await settle(page, 800);
    if (!(await panel.count())) break;
    await panel.first().getByRole('button', { name: /close|dismiss|hide|collapse|minimi[sz]e|×|✕/i }).first().click({ timeout: 3000 }).catch(() => {}); await settle(page, 800);
  }
  return !(await panel.count());
};
const browser = await launch();
const save = () => writeFileSync(`${out}/rows.json`, JSON.stringify(rows, null, 1));
for (const [vp, tag] of [['desktop', '1440x900'], ['laptop', '1280x800']]) {
  const { page, log } = await openContext(browser, { viewport: vp });
  const finish = (id, r) => { Object.assign(r, since(log, r._m)); delete r._m; const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length; r.rag = r.error || dirty || r.rag === 'FAIL' ? 'FAIL' : 'PASS'; r.id = id; r.vp = tag; rows.push(r); save(); console.log(r.rag, id, tag, r.detail || r.error || ''); };
  const shot = (id) => page.screenshot({ path: `${out}/${id}_${vp}.png`, fullPage: false }).catch(() => {});
  { const r = { _m: mark(log) }; // T-APP-01 open
    try { const resp = await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 8000);
      const t = await page.locator('body').innerText(); writeFileSync(`${out}/home_${vp}.txt`, t);
      r.detail = `opened /, http ${resp.status()}, ${t.length} chars, title "${await page.title()}"`; r.rag = resp.status() < 400 && t.trim().length > 40 && !BAD.test(t.slice(0, 600)) ? 'PASS' : 'FAIL'; } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await shot('T-APP-01'); finish('T-APP-01', r); }
  { const r = { _m: mark(log) }; // T-APP-02 nav: click every nav item
    try { const nav = page.locator('nav a:visible, nav button:visible, [role=tab]:visible, aside a:visible, aside button:visible');
      const n = Math.min(await nav.count(), 12); const seen = [];
      for (let i = 0; i < n; i++) { const el = nav.nth(i); const name = ((await el.innerText().catch(() => '')) || '').trim().replace(/\s+/g, ' ').slice(0, 40); if (!name) continue;
        await el.click({ timeout: 8000 }).catch(() => {}); await settle(page, 2500); const t = await page.locator('body').innerText(); seen.push(`${name}:${t.length}${BAD.test(t) ? ':ERRTEXT' : ''}`);
        await page.screenshot({ path: `${out}/T-APP-02_${i}_${vp}.png` }).catch(() => {}); }
      r.detail = `nav items clicked ${seen.length}: ${seen.join(' | ')}`; r.rag = seen.length && !seen.some((s) => s.endsWith('ERRTEXT')) ? 'PASS' : 'FAIL'; } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await shot('T-APP-02'); finish('T-APP-02', r); }
  { const r = { _m: mark(log) }; // T-APP-03 data shows
    try { await page.goto(APP + '/', { waitUntil: 'domcontentloaded' }); await settle(page, 6000); const closed3 = await closeGenie(page);
      const cells = await page.locator('tbody tr, [role=row], [data-record], .card, [class*=card]').count(); const t = await page.locator('body').innerText();
      const empty = /no (data|rows|records|results)( yet)?|nothing to show|empty/i.exec(t);
      r.detail = `genie panel closed ${closed3}; rows/cards ${cells}; empty text ${empty ? JSON.stringify(empty[0]) : 'none'}`; r.rag = cells > 0 && !empty ? 'PASS' : 'FAIL'; } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await shot('T-APP-03'); finish('T-APP-03', r); }
  { const r = { _m: mark(log) }; // T-APP-04 first record opens
    try { const closed4 = await closeGenie(page); const row = page.locator('tbody tr, [role=row]:not([role=columnheader]), [data-record]').first(); await row.waitFor({ timeout: 15000 }); await row.click(); await settle(page, 3000);
      const t = await page.locator('body').innerText(); r.detail = `genie panel closed ${closed4}; opened first record, ${t.length} chars`; r.rag = !BAD.test(t) ? 'PASS' : 'FAIL'; } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await shot('T-APP-04'); finish('T-APP-04', r); }
  { const r = { _m: mark(log) }; // T-APP-05 console and network clean over the whole pass
    r.detail = 'whole-pass console and network check'; r.rag = 'PASS'; await shot('T-APP-05'); finish('T-APP-05', { ...r, _m: { consoleErrors: 0, pageErrors: 0, badResponses: 0, failedRequests: 0 } }); }
  await page.context().close();
}
if (a.dash) { // dashboard: datasets through the API, then the published page in the browser
  const d = await api(`/api/2.0/lakeview/dashboards/${a.dash}`); const ser = JSON.parse(d.j?.serialized_dashboard || '{}'); const ds = ser.datasets || [];
  const pages = ser.pages || []; const widgets = pages.flatMap((p) => p.layout || []);
  const res = []; for (const s of ds) { const q = Array.isArray(s.queryLines) ? s.queryLines.join('\n') : s.query; const r = await api('/api/2.0/sql/statements', { method: 'POST', body: JSON.stringify({ warehouse_id: a.warehouse, statement: `SELECT * FROM (${q.replace(/;\s*$/, '')}) LIMIT 5`, wait_timeout: '50s' }) });
    res.push({ name: s.displayName || s.name, state: r.j?.status?.state, rows: (r.j?.result?.data_array || []).length, err: r.j?.status?.error?.message?.slice(0, 160) }); }
  writeFileSync(`${out}/dash_datasets.json`, JSON.stringify({ status: d.status, name: d.j?.display_name, lifecycle: d.j?.lifecycle_state, widgets: widgets.length, res }, null, 1));
  for (const [vp, tag] of [['desktop', '1440x900'], ['laptop', '1280x800']]) {
    const { page, log } = await openContext(browser, { viewport: vp }); const r = { _m: mark(log) };
    try { await page.goto(`${HOST}/dashboardsv3/${a.dash}/published`, { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 20000); const t = await page.locator('body').innerText(); writeFileSync(`${out}/dash_${vp}.txt`, t);
      const errTiles = (t.match(/Error|failed to load|Unable to render|doesn.t exist/gi) || []).length;
      r.detail = `dashboard "${d.j?.display_name}" ${widgets.length} widgets, ${ds.length} datasets (${res.filter((x) => x.state === 'SUCCEEDED' && x.rows > 0).length} return rows, ${res.filter((x) => x.state !== 'SUCCEEDED').length} fail); error tiles in text ${errTiles}; page chars ${t.length}`;
      r.rag = d.status === 200 && ds.length && res.every((x) => x.state === 'SUCCEEDED' && x.rows > 0) && !errTiles ? 'PASS' : 'FAIL'; } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await page.screenshot({ path: `${out}/DASH_${vp}.png` }).catch(() => {}); Object.assign(r, since(log, r._m)); delete r._m; r.id = 'T-DASH-01'; r.vp = tag; r.rag = r.error ? 'FAIL' : r.rag; rows.push(r); save(); console.log(r.rag, r.id, tag, r.detail || r.error); await page.context().close();
  }
}
if (a.alert) { const al = await api(`/api/2.0/sql/alerts/${a.alert}`); const al2 = al.status === 200 ? al : await api(`/api/2.0/alerts/${a.alert}`);
  const sch = al2.j?.schedule || al2.j?.condition ? al2.j : {}; const r = { id: 'ALERT', vp: 'api', detail: `http ${al2.status}, name ${al2.j?.display_name || al2.j?.name}, state ${al2.j?.state}, schedule ${JSON.stringify(al2.j?.schedule || al2.j?.options?.schedule || null)}, paused ${al2.j?.pause_status || ''}`, consoleErrors: [], pageErrors: [], badResponses: [], rag: al2.status === 200 && (al2.j?.schedule || al2.j?.options?.schedule) ? 'PASS' : 'FAIL' };
  rows.push(r); save(); console.log(r.rag, r.id, r.detail); }
await browser.close();
