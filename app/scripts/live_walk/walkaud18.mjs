// One-row walk (REQ-AUD-18..20): installed App skips the setup wizard (/api/defaults envSkipsSetupWizard), reports its build, home loads clean at both viewports.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'aud18' });
const browser = await launch();
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const id = `REQ-AUD-18_${viewport}`;
  const row = { id, viewport };
  try {
    const resp = await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    row.status = resp?.status();
    await settle(page, 4000);
    row.defaults = await page.evaluate(async () => { const d = await (await fetch('/api/defaults')).json(); return { envSkipsSetupWizard: d.envSkipsSetupWizard, build: d.build }; });
    row.health = await page.evaluate(async () => { const h = await (await fetch('/api/health')).json(); return { build: h.build }; });
    row.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href*=assets]')].map((e) => e.src || e.href).filter((u) => /assets\//.test(u)).map((u) => u.split('/').pop()));
    row.wizardVisible = /setup wizard|personal access token/i.test(await page.locator('body').innerText());
    row.shot = `shots/${id}.png`;
    await page.screenshot({ path: `${a.out}/${row.shot}` });
  } catch (e) { row.error = String(e.message).slice(0, 400); }
  Object.assign(row, log);
  row.rag = !row.error && row.status === 200 && row.defaults?.envSkipsSetupWizard === true && !row.wizardVisible && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  if (row.rag !== 'PASS') red++;
  console.log(`${row.rag} ${id} skip=${row.defaults?.envSkipsSetupWizard} build=${JSON.stringify(row.health?.build)} assets=${(row.assets || []).join(',')} console=${log.consoleErrors.length} bad=${log.badResponses.join(',')} ${row.error || ''}`);
  res.rows.push(row);
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
