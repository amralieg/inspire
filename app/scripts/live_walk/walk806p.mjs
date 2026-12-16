// REQ-806 live walk: Review with 600 use cases opens usable under 3000 ms (the bar never moves).
// Usage: --phase probe  (defaults, wizard skipped, served asset hash)   |   --phase review --session <id> [--loads 3]
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const BAR_MS = 3000;
const res = results(out, { walk: `walk806p-${a.phase || 'review'}` });
const browser = await launch();
let red = 0;
if (a.phase === 'probe') {
  const { context, page, log } = await openContext(browser, { viewport: 'desktop' });
  const row = { id: 'R01_install' };
  try {
    await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
    row.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.getAttribute('src') || e.getAttribute('href')).filter((s) => /assets\//.test(s)));
    row.defaults = await page.evaluate(async () => { const r = await fetch('/api/defaults'); return { status: r.status, body: await r.json().catch(() => null) }; });
    row.sessions = await page.evaluate(async () => { const d = await (await fetch('/api/defaults')).json(); const r = await fetch(`/api/inspire/sessions?inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}`); return { status: r.status, text: (await r.text()).slice(0, 400) }; });
  } catch (e) { row.error = String(e.message).slice(0, 300); }
  Object.assign(row, log); res.rows.push(row); console.log(JSON.stringify(row).slice(0, 1500));
} else if (a.phase === 'diag') {
  const { context, page, log } = await openContext(browser, { viewport: 'desktop' });
  const row = { id: 'D_api', calls: [] };
  try {
    await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 2000);
    row.calls = await page.evaluate(async (sid) => {
      const d = await (await fetch('/api/defaults')).json();
      const q = `inspire_database=${encodeURIComponent(d.inspireDatabase)}&warehouse_id=${encodeURIComponent(d.warehouseId)}&session_id=${sid}`;
      const out = [];
      for (const p of ['results', 'usecases', 'results']) {
        const t = performance.now(); const r = await fetch(`/api/inspire/${p}?${q}`); const text = await r.text(); const ms = Math.round(performance.now() - t);
        out.push({ p, status: r.status, ms, bytes: text.length, head: text.slice(0, 160) });
      }
      return out;
    }, a.session);
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'commit' }); await settle(page, 20000);
    row.body = (await page.locator('body').innerText()).slice(0, 600);
    await page.screenshot({ path: `${out}/diag.png` });
  } catch (e) { row.error = String(e.message).slice(0, 300); }
  Object.assign(row, log); res.rows.push(row); console.log(JSON.stringify(row).slice(0, 2500));
} else {
  const loads = Number(a.loads) || 3;
  for (const viewport of ['desktop', 'laptop']) {
    const id = `R_${viewport}`; const row = { id, viewport, loadsMs: [], bar: BAR_MS };
    const { context, page, log } = await openContext(browser, { viewport });
    try {
      for (let i = 0; i < loads; i++) {
        await page.goto('about:blank');
        const t0 = Date.now();
        await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'commit', timeout: 60000 });
        await page.locator('[data-use-case-row]').first().waitFor({ state: 'visible', timeout: 60000 });
        row.loadsMs.push(Date.now() - t0);
        if (i === loads - 1) { row.shot = `shots/${id}.png`; await page.screenshot({ path: `${out}/${row.shot}` }); }
      }
      row.rowsVisible = await page.locator('[data-use-case-row]').count();
      row.showAll = (await page.getByRole('button', { name: /^Show all \d+/ }).first().innerText().catch(() => '')).trim();
    } catch (e) { row.error = String(e.message).split('\n')[0].slice(0, 300); }
    Object.assign(row, log);
    row.rag = !row.error && row.loadsMs.length === loads && row.loadsMs.every((m) => m < BAR_MS) && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
    if (row.rag !== 'PASS') red++;
    console.log(`${row.rag} ${id} loadsMs=${row.loadsMs.join(',')} rows=${row.rowsVisible} showAll="${row.showAll}" console=${log.consoleErrors.length} page=${log.pageErrors.length} bad=${log.badResponses.join(',')} ${row.error || ''}`);
    res.rows.push(row); await context.close();
  }
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
