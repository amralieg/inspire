// REQ-046: a vibe build with an unmet ask publishes the met part and lists the unmet ask (the card says "published with N unmet asks", never "held").
// Usage: walk046.mjs <name> -- --phase hash --built Cvo2vtHT,IjnZnic5,BHxzpTyg     (served asset hash = built hash, both viewports, one screenshot each)
//        walk046.mjs <name> -- --phase start --session <id> --uc-id <AIxxxUCxxx> [--vibe "<text>"]   (adds an unmatchable vibe and starts the rebuild; never waits, REQ-1088)
//        walk046.mjs <name> -- --phase check --session <id> --uc-id <AIxxxUCxxx>   (reads the Build page after the build job ends)
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const VIBE = 'Add a satellite imagery map of every customer street address with live traffic overlay';
const a = args();
const res = results(a.out, { walk: 'req-046', session: a.session, phase: a.phase });
const browser = await launch();
const viewports = a.vp ? [a.vp] : a.phase === 'start' ? ['desktop'] : ['desktop', 'laptop']; // start queues the rebuild once; a second start at laptop hits the open rebuild dialog
for (const viewport of viewports) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const m = mark(log); const r = { id: `REQ-046-${a.phase}`, viewport };
  try {
    if (a.phase === 'hash') {
      await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
      const served = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => (e.src || e.href).split('/').pop()).filter((n) => /^index-.*\.(js|css)$/.test(n)));
      const built = String(a.built || '').split(',').filter(Boolean);
      const hashes = served.map((n) => n.replace(/^index-/, '').replace(/\.(js|css)$/, ''));
      r.served = hashes; r.built = built;
      r.rag = hashes.length && hashes.every((h) => built.includes(h)) ? 'PASS' : 'FAIL';
    } else {
      await page.goto(`${APP}/#/build/${a.session}/${a['uc-id']}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForFunction(() => !document.querySelector('[role=status], .animate-spin'), null, { timeout: 90000 }).catch(() => {});
      await settle(page, 4000);
      const pick = page.getByRole('button', { name: new RegExp(a['uc-id']) }).first();
      if (await pick.count()) { await pick.click().catch(() => {}); await settle(page, 3000); }
      if (a.phase === 'start') {
        const dlg = page.locator('[role=dialog]');
        await page.getByRole('button', { name: /Add or change features/ }).first().click();
        await dlg.waitFor({ state: 'visible', timeout: 30000 });
        await dlg.locator('textarea').first().fill(a.vibe || VIBE);
        await dlg.getByRole('button', { name: /Add vibe/ }).click(); await settle(page, 1500);
        await dlg.locator('[data-rebuild]').click(); await page.waitForTimeout(6000);
      }
      r.bodyText = (await page.locator('body').innerText().catch(() => '')).replace(/\n+/g, ' / ').slice(0, 1500);
      r.note = await page.locator('[data-asset-note], [data-check]').allInnerTexts().catch(() => []);
      r.rag = 'AMBER';
    }
  } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); r.rag = 'FAIL'; }
  r.shot = `shots/REQ-046_${a.phase}_${viewport}.png`;
  await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m));
  if (r.rag === 'PASS' && (r.consoleErrors.length || r.pageErrors.length || r.badResponses.length)) r.rag = 'FAIL';
  res.rows.push(r); res.save(); await context.close();
}
await browser.close();
