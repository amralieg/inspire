// REQ-C65-005 / REQ-1223 live row: the Monitor and Review pages of an installed App hold the ui-flow probe at 0 smallTargets, 0 plainChoices, 0 hiddenUnderFooter at 1440x900 and 1280x800.
// Monitor: when the empty-tables link "Add sample rows on the Generate data page" is shown it is at least 24 px tall. Review: the type chips are icon cards (plainChoices empty).
// Usage (submit_walk.py): first copy the probe next to this script, `cp app/frontend/test/ui/support/uiFlowProbe.js app/scripts/live_walk/uiFlowProbe.js` (not committed), then
//   submit_walk.py ... walkc65005.mjs NAME -- [--session ID] [--max 3]
// Without --session it takes the first run cards of #/start (data-run). One screenshot per page and viewport: shots/REQ-1223_<page>_<viewport>.png; a PASS row needs a clean probe and no console or 4xx/5xx.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { args, APP, launch, openContext, results, settle } from './walklib.mjs';

const a = args();
const probeSrc = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'uiFlowProbe.js'), 'utf8');
const res = results(a.out, { walk: 'REQ-1223', title: 'Monitor and Review: 0 smallTargets, 0 plainChoices, 0 hiddenUnderFooter' });
const browser = await launch();
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  let sessions = a.session ? [a.session] : [];
  const pages = []; let servedIndex = '';
  try {
    if (!sessions.length) {
      await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
      await page.locator('[data-run]').first().waitFor({ timeout: 30000 });
      sessions = (await page.locator('[data-run]').evaluateAll((els) => els.map((e) => e.getAttribute('data-run')))).filter(Boolean).slice(0, Number(a.max) || 3);
    }
    servedIndex = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((x) => x.getAttribute('src')).find((x) => /assets\/index-/.test(x)) || 'none');
    console.log(`served ${viewport} ${servedIndex}`); res.servedIndex = servedIndex;
    for (const kind of ['monitor', 'review']) {
      for (const s of sessions) {
        const id = `REQ-1223_${kind}_${s}_${viewport}`;
        const row = { id, viewport, title: `${kind} ${s}`, failures: [] };
        try {
          await page.goto(`${APP}/#/${kind}/${s}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
          const p = JSON.parse(await page.evaluate(probeSrc));
          row.probe = { smallTargets: p.smallTargets, plainChoices: p.plainChoices, hiddenUnderFooter: p.hiddenUnderFooter };
          for (const k of ['smallTargets', 'plainChoices', 'hiddenUnderFooter']) if (p[k].length) row.failures.push(`${k}: ${p[k].join(' | ').slice(0, 300)}`);
          const link = page.getByRole('button', { name: 'Add sample rows on the Generate data page' });
          row.emptyTablesLink = await link.count() ? await link.first().evaluate((el) => { const r = el.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; }) : 'not shown';
          row.bodyStart = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 200);
        } catch (e) { row.failures.push(`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`); }
        row.shot = `shots/${id}.png`;
        await page.screenshot({ path: `${a.out}/${row.shot}` }).catch((e) => { row.shotError = e.message.slice(0, 100); });
        pages.push(row);
      }
    }
  } catch (e) { pages.push({ id: `REQ-1223_${viewport}`, viewport, failures: [`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`] }); }
  const errors = { consoleErrors: log.consoleErrors, pageErrors: log.pageErrors, badResponses: log.badResponses };
  for (const row of pages) {
    row.rag = !row.failures.length && !errors.consoleErrors.length && !errors.pageErrors.length && !errors.badResponses.length ? 'PASS' : 'FAIL';
    Object.assign(row, errors); if (row.rag !== 'PASS') red++;
    console.log(`${row.rag} ${row.id} probe=${JSON.stringify(row.probe || {})} link=${row.emptyTablesLink || ''} failures=${row.failures.join(' | ')} console=${errors.consoleErrors.length} bad=${errors.badResponses.join(',')}`);
    res.rows.push(row);
  }
  if (!pages.length || !sessions.length) { red++; console.log(`FAIL no run to open at ${viewport}`); }
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
