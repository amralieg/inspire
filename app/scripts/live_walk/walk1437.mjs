// REQ-1437 (C89-MISSINGTABLE-500): on an installed build, every parameterless GET /api route answers non-5xx for a fresh session whose database has no __inspire_* tables yet.
// Usage: --db catalog.schema (an existing schema holding none of the __inspire_ tables) --warehouse ID. Routes: routes1437.txt (read from the backend source). Signed-in page, no UI surface.
import fs from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out;
if (!a.db || !a.warehouse) throw new Error('--db and --warehouse required');
const routes = fs.readFileSync(new URL('./routes1437.txt', import.meta.url), 'utf8').split('\n').filter(Boolean);
const res = results(out, { walk: 'REQ-1437', title: 'Missing __inspire tables never give a 5xx' });
const browser = await launch(); let red = 0;
for (const viewport of a.viewport ? [a.viewport] : ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const id = `REQ-1437_${viewport}`; const failures = []; let statuses = {};
  try {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
    const sid = String(900000 + Math.floor(Math.random() * 90000));
    statuses = await page.evaluate(async ({ routes, db, wh, sid }) => {
      const q = new URLSearchParams({ inspire_database: db, warehouse_id: wh, session_id: sid, use_case_id: 'x' });
      const o = {};
      for (const r of routes) { try { const resp = await fetch(`${r}?${q}`); o[r] = resp.status; if (resp.status >= 500) o[r + ' body'] = (await resp.text()).slice(0, 300); } catch (e) { o[r] = `err ${e.message}`; } }
      return o;
    }, { routes, db: a.db, wh: a.warehouse, sid });
    for (const [r, s] of Object.entries(statuses)) if (!r.endsWith(' body') && (typeof s !== 'number' || s >= 500)) failures.push(`${r} -> ${s} ${statuses[r + ' body'] || ''}`);
    log.note = `${routes.length} GET routes probed, statuses ${JSON.stringify(Object.entries(statuses).filter(([r]) => !r.endsWith(' body')).map(([, v]) => v).reduce((m, s) => ((m[s] = (m[s] || 0) + 1), m), {}))}`;
  } catch (e) { failures.push(`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`); }
  const shot = `shots/${id}.png`; await page.screenshot({ path: `${out}/${shot}` }).catch(() => {});
  const bad = log.badResponses.filter((b) => !/^(4\d\d) GET \/api\//.test(b)); // the probe's own 4xx answers (missing params) are not page faults; 5xx are failures above
  const consoleErrors = log.consoleErrors.filter((c) => !/status of 4\d\d/.test(c)); // the probe's own 4xx answers are the test input, 5xx are failures above
  const rag = !failures.length && !consoleErrors.length && !log.pageErrors.length && !bad.length ? 'PASS' : 'FAIL';
  if (rag !== 'PASS') red++;
  console.log(`${rag} ${id} failures=${failures.join(' | ')} console=${consoleErrors.length} page=${log.pageErrors.length} bad=${bad.join(',')} ${log.note || ''}`);
  res.rows.push({ id, viewport, rag, failures, shot, note: log.note, statuses, consoleErrors, pageErrors: log.pageErrors, badResponses: bad });
  await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
