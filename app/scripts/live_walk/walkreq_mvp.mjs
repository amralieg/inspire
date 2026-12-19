// REQ-179 / REQ-197 / REQ-210 on an already built MVP (read-only: never starts a build).
// Usage: walkreq_mvp.mjs <name> -- --session <id> --uc-id AI010UC001 --vp desktop|laptop
// REQ-179: the Build page of the built MVP reads ready and offers Open App. REQ-197: the published App opens and serves data (not "waiting for access"). REQ-210: the published App keeps one name (no "-v2") and no Genie/App text names a "__candidate" view.
import { reqMvpVerdict } from './mvpChecks.mjs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'req-mvp', session: a.session });
const browser = await launch();
const { page, log, viewport, theme } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const seen = {};
async function row(id, title, fn) {
  const m = mark(log); const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 1500);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m));
  r.rag = r.error || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.save();
}
await row('REQ-179', 'Built MVP page reads ready and offers Open App', async () => {
  await page.goto(`${APP}/#/build/${a.session}/${a['uc-id']}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => !document.querySelector('[role=status], .animate-spin'), null, { timeout: 90000 }).catch(() => {});
  await settle(page, 4000);
  seen.body = (await page.locator('body').innerText()).replace(/\n+/g, ' / ');
  seen.href = await page.locator('a:has-text("Open App")').first().getAttribute('href').catch(() => null);
  return { ...reqMvpVerdict.ready(seen), href: !!seen.href };
});
let appBody = '';
await row('REQ-197', 'Published App opens and serves data, not "waiting for access"', async () => {
  if (!seen.href) return { rag: 'FAIL', cause: 'no Open App link on the Build page' };
  await page.goto(seen.href, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await settle(page, 8000);
  // The App can open on its Genie panel: the data view is the Screen tab.
  const scr = page.getByRole('button', { name: /^Screen$/ }).first();
  if (await scr.count()) { await scr.click().catch(() => {}); await settle(page, 6000); }
  appBody = (await page.locator('body').innerText()).replace(/\n+/g, ' / ');
  seen.appUrlHost = new URL(page.url()).host.replace(/^[^.]*-\d+\./, '<id>.');
  seen.appText = appBody.slice(0, 500);
  return { ...reqMvpVerdict.served(appBody), appText: seen.appText };
});
await row('REQ-210', 'One App name (no -v2) and no __candidate view named on the built MVP', async () => {
  const v = reqMvpVerdict.names(seen.body, seen.href || '', appBody);
  return v;
});
res.save(); await browser.close();
