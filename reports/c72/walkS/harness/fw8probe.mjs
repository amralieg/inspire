// Install proof: /api/defaults reports the wizard skipped; served index assets; one home screenshot per viewport.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const res = results(out, { walk: 'fw8probe' });
const browser = await launch(); let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const row = { id: `INSTALL_${viewport}`, viewport };
  try {
    const d = await page.goto(`${APP}/api/defaults`, { waitUntil: 'domcontentloaded' });
    row.defaultsStatus = d.status(); const body = await d.text();
    try { const j = JSON.parse(body); row.defaults = { envSkipsSetupWizard: j.envSkipsSetupWizard, agentVersion: j.agentVersion, keys: Object.keys(j).filter((k) => /wizard|setup|version/i.test(k)) }; } catch (e) { row.defaultsRaw = body.slice(0, 300); }
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    row.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    row.shot = `shots/INSTALL_${viewport}.png`; await page.screenshot({ path: `${out}/${row.shot}` });
    row.text = (await page.locator('body').innerText()).slice(0, 300);
  } catch (e) { row.error = String(e.message).slice(0, 300); }
  Object.assign(row, log);
  row.rag = !row.error && row.defaults?.envSkipsSetupWizard === true && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  if (row.rag !== 'PASS') red++; res.rows.push(row); console.log(JSON.stringify({ id: row.id, rag: row.rag, defaults: row.defaults, assets: row.assets, bad: log.badResponses, con: log.consoleErrors, err: row.error }));
  await context.close();
}
res.save(); await browser.close(); process.exit(red ? 1 : 0);
