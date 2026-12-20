// c121a1: REQ-1283 on the hub App as the walk's non-admin user: the Build MVP wizard's Lakebase check
// (GET /api/inspire/implement/lakebase?catalog_check=1) must answer 200, never 403, at 1440x900 and 1280x800, with no console errors.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'lakebase1283' });
const browser = await launch();
for (const vp of ['desktop', 'laptop']) {
  const { page, log, context } = await openContext(browser, { viewport: vp, theme: 'light' });
  const m = mark(log); const r = { id: `REQ1283_${vp}`, viewport: vp, steps: [] };
  try {
    await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
    r.steps.push('opened the hub home');
    r.lakebase = await page.evaluate(async () => {
      const x = await fetch('/api/inspire/implement/lakebase?catalog_check=1&tables=', { credentials: 'same-origin' });
      return { status: x.status, body: (await x.text()).slice(0, 400) };
    });
    r.steps.push(`GET implement/lakebase answered ${r.lakebase.status}`);
    r.pass = r.lakebase.status === 200 && !/permission required|forbidden/i.test(r.lakebase.body);
  } catch (e) { r.error = String(e.message).split('\n')[0]; r.pass = false; }
  r.shot = `shots/REQ1283_${vp}.png`; await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
  r.log = since(log, m); r.rag = r.pass && !r.log.consoleErrors.length && !r.log.badResponses.length ? 'PASS' : 'FAIL';
  res.rows.push(r); res.save(); await context.close();
}
await browser.close(); res.save();
