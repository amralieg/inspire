// Vibe rebuild of a built MVP (REQ-045/046/047): Build page > Add or change features > one Add vibe per --ask (repeatable via ';;') > Rebuild. Screenshot per stage.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session; const uc = a.uc || 'AI001UC001';
if (!session || !a.asks) throw new Error('--session and --asks required');
const res = results(out, { walk: 'vibe-rebuild', session });
const browser = await launch();
const { page, log } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const shot = async (tag, extra = {}) => { res.rows.push({ id: tag, ...extra }); res.save(); await page.screenshot({ path: `${out}/shots/${tag}.png` }).catch(() => {}); console.log(tag, JSON.stringify(extra).slice(0, 600)); };
await page.goto(`${APP}/#/build/${session}/${uc}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
await page.getByRole('button', { name: /^Add or change features/ }).first().click(); await settle(page, 2500);
const dlg = page.locator('[role=dialog]').first();
await shot('dialog', { text: (await dlg.innerText()).replace(/\n+/g, ' / ').slice(0, 800) });
for (const [i, ask] of String(a.asks).split(';;').entries()) {
  await dlg.locator('textarea').first().fill(ask.trim()); await page.waitForTimeout(600);
  await dlg.getByRole('button', { name: /Add vibe/ }).click(); await page.waitForTimeout(1500);
  await shot(`added${i}`, { ask });
}
const w = await dlg.locator('[aria-label="Changes waiting"]').innerText().catch(() => '');
await shot('waiting', { waiting: w.replace(/\n+/g, ' / ') });
const rb = dlg.locator('[data-rebuild]');
const label = (await rb.innerText()).trim(); const dis = await rb.isDisabled();
await shot('prerebuild', { label, disabled: dis });
if (a.build && !dis) { await rb.click(); await page.waitForTimeout(8000); await shot('afterrebuild', { body: (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 1200) }); }
res.log = log; res.save(); await browser.close();
