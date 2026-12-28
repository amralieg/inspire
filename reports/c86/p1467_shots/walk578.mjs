// REQ-578 (runs list shows the values and average score): open the runs list at 1440x900 and 1280x800, read the finished run's row. Args: --out dir
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const res = results(out, { walk: 'req578' });
const browser = await launch(); let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const row = { id: 'REQ-578', viewport, theme: 'light' };
  try {
    for (const route of ['/#/home', '/#/start', '/#/runs']) {
      await page.goto(APP + route, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 12000);
      const text = await page.locator('body').innerText();
      row['text' + route] = text.slice(0, 1500);
      if (/Live walk/.test(text)) { row.route = route; row.text = text.slice(0, 1500); break; }
    }
    row.shot = `shots/REQ-578_${viewport}.png`; await page.screenshot({ path: `${out}/${row.shot}` });
    const full = await page.locator('body').innerText(); const i = full.indexOf('PREVIOUS RUNS'); const t = i >= 0 ? full.slice(i, i + 1500) : ''; row.runsSection = t;
    row.hasRun = /Live walk/.test(t); row.pageValue = (full.match(/OVERALL VALUE[^\n]*\n[^\n]*/) || [''])[0];
    row.hasValue = /(\$|USD|€|£)\s?\d|\d+(\.\d+)?\s?[KMB]\b/.test(t);
    row.hasScore = /(avg|average)[^\n]{0,20}score|score[^\n]{0,20}\d/i.test(t);
  } catch (e) { row.error = String(e.message).slice(0, 300); }
  Object.assign(row, log);
  row.rag = !row.error && row.hasRun && row.hasValue && row.hasScore && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  console.log(row.rag, viewport, row.route, row.hasRun, row.hasValue, row.hasScore); res.rows.push(row); await context.close();
}
res.save?.(); await browser.close();
