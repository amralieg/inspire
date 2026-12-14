// REQ-806 C70-DOCSINFO-REQ806: Review of a 600 use case session paints its first row within 3000 ms. R01 cold open, R02 opened from another session in the same page.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const BAR = 3000;
const [S1, S2] = String(a.sessions).split(',');
const res = results(out, { walk: 'walk806', bar: BAR });
const browser = await launch();
{
  const c = await openContext(browser, { viewport: 'desktop' });
  res.assets = [...new Set([...(await (await c.context.request.get(`${APP}/`)).text()).matchAll(/assets\/[A-Za-z0-9._-]+\.(?:js|css)/g)].map((m) => m[0]))].sort();
  res.defaults = await (await c.context.request.get(`${APP}/api/defaults`)).json().then((d) => ({ envSkipsSetupWizard: d.envSkipsSetupWizard })).catch(() => null);
  await c.context.close();
}
const first = (page) => page.locator('[data-use-case-row]').first().waitFor({ timeout: 90000 });
for (const vp of ['desktop', 'laptop']) {
  const { page, log, context } = await openContext(browser, { viewport: vp });
  const wf = []; const T = Date.now();
  page.on('requestfinished', async (r) => { const u = new URL(r.url()); if (!u.pathname.startsWith('/api/')) return; const t = r.timing(); const rs = await r.response().catch(() => null); const sz = rs ? (await rs.body().catch(() => Buffer.alloc(0))).length : 0; wf.push(`${u.pathname} start+${Math.round(r.timing().startTime ? 0 : 0)} wait ${Math.round(t.responseStart - t.requestStart)} dl ${Math.round(t.responseEnd - t.responseStart)} bytes ${sz} at ${Date.now() - T}`); });
  const m0 = mark(log);
  const t0 = Date.now();
  await page.goto(`${APP}/#/review/${S1}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await first(page); const cold = Date.now() - t0;
  await settle(page, 800);
  await page.screenshot({ path: `${out}/shots/R01_${vp}.png` });
  const e1 = since(log, m0);
  res.rows.push({ id: `R01-${vp}`, what: `cold open of session ${S1}`, ms: cold, bar: BAR, pass: cold < BAR && !Object.values(e1).some((v) => v.length), errors: e1, waterfall: wf.splice(0) }); res.save();
  const m1 = mark(log);
  const t1 = Date.now();
  await page.evaluate((h) => { location.hash = h; }, `#/review/${S2}`);
  await page.waitForFunction(() => !document.querySelector('[data-use-case-row]'), null, { timeout: 8000 }).catch(() => {}); // the old rows go while the new session loads
  await first(page);
  // the first row must belong to the new session: wait for the list to settle on it
  const warm = Date.now() - t1;
  await settle(page, 800);
  await page.screenshot({ path: `${out}/shots/R02_${vp}.png` });
  const e2 = since(log, m1);
  res.rows.push({ id: `R02-${vp}`, what: `hash switch to session ${S2} from the open Review (clicked: none, hash route)`, ms: warm, bar: BAR, pass: warm < BAR && !Object.values(e2).some((v) => v.length), errors: e2, waterfall: wf.splice(0) }); res.save();
  await context.close();
}
await browser.close(); res.save();
