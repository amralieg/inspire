// Smoke walk: the home page at every viewport and theme; one screenshot each; RAG per cell.
// Also dumps the visible buttons/links of the home page so the journey walk can be written against the real labels.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const res = results(out, { walk: 'smoke' });
const browser = await launch();
let red = 0;
for (const viewport of Object.keys(VIEWPORTS)) {
  for (const theme of THEMES) {
    const { context, page, log } = await openContext(browser, { viewport, theme });
    const id = `HOME_${viewport}_${theme}`;
    const row = { id, viewport, theme };
    try {
      const resp = await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
      row.status = resp?.status();
      await settle(page, 4000);
      row.title = await page.title();
      // Served asset hash vs the build's (--expect index-HASH.js): the evidence CLAUDE.md section 5 asks for.
      const html = await (await context.request.get(APP + '/')).text();
      row.servedAssets = [...new Set(html.match(/assets\/index-[A-Za-z0-9_.-]+\.js/g) || [])];
      row.hashMatch = !!a.expect && row.servedAssets.some((s) => s.includes(String(a.expect)));
      row.htmlTheme = await page.evaluate(() => document.documentElement.className + ' ' + (document.documentElement.dataset.theme || ''));
      row.text = (await page.locator('body').innerText()).slice(0, 600);
      row.shot = `shots/${id}.png`;
      await page.screenshot({ path: `${out}/${row.shot}`, fullPage: false });
      if (viewport === 'desktop' && theme === 'light') {
        const controls = await page.evaluate(() => [...document.querySelectorAll('button, a, [role=button], [role=tab], input, select')]
          .filter((e) => e.offsetParent !== null).map((e) => `${e.tagName.toLowerCase()}|${e.getAttribute('role') || ''}|${(e.getAttribute('aria-label') || e.innerText || e.value || '').trim().slice(0, 80)}`));
        writeFileSync(`${out}/home_controls.txt`, controls.join('\n'));
      }
    } catch (e) {
      row.error = String(e.message).slice(0, 400);
    }
    Object.assign(row, log);
    row.rag = !row.error && row.status === 200 && (!a.expect || row.hashMatch) &&!log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
    if (row.rag !== 'PASS') red++;
    console.log(`${row.rag} ${id} status=${row.status} hash=${row.hashMatch} served=${row.servedAssets} console=${log.consoleErrors.length} page=${log.pageErrors.length} bad=${log.badResponses.join(',')} ${row.error || ''}`);
    res.rows.push(row);
    await context.close();
  }
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
