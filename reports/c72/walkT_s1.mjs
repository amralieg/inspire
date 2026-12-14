// walkT step 1: wizard skipped (defaults/health) and served asset hash, both viewports.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'walkT_s1' }); const browser = await launch();
for (const vp of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport: vp, theme: 'light' }); const { page, log } = ctx;
  const m = mark(log); const r = { id: `T01_install_${vp}`, vp };
  try {
    await page.goto(`${APP}/#/home`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    r.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    r.defaults = await page.evaluate(async () => { const d = await (await fetch('/api/defaults')).json(); return { isDatabricksApp: d.isDatabricksApp, autoSetup: d.autoSetup, hasHost: !!d.databricksHost, warehouseId: d.warehouseId, inspireDatabase: d.inspireDatabase }; });
    r.health = await page.evaluate(async () => { const h = await (await fetch('/api/health')).json(); return Object.fromEntries(Object.entries(h).filter(([k, v]) => typeof v !== 'object').slice(0, 14)); });
    r.setupComplete = await page.evaluate(() => localStorage.getItem('db_setup_complete'));
    r.hasGetStarted = await page.getByRole('button', { name: 'Get Started' }).first().isVisible().catch(() => false);
    r.text = (await page.locator('body').innerText()).slice(0, 400);
  } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  r.shot = `shots/T01_install_${vp}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m)); res.rows.push(r); res.save(); console.log(JSON.stringify(r).slice(0, 900));
  await ctx.context.close();
}
await browser.close();
