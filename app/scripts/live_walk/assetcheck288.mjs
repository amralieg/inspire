// REQ-288 evidence: served asset names (content-hashed) from the App index page must contain the build's names, at both viewports, with a screenshot each.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'assetcheck288' });
const browser = await launch();
const expected = String(a['build-assets'] || '').split(',').filter(Boolean).sort();
for (const vp of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport: vp, theme: 'light' });
  const r = { id: `HASH_${vp}`, viewport: vp, expected };
  try {
    const html = await (await context.request.get(`${APP}/`)).text();
    r.served = [...new Set([...html.matchAll(/assets\/[A-Za-z0-9._-]+\.(?:js|css)/g)].map((m) => m[0]))].sort();
    r.hashMatch = expected.length > 0 && expected.every((x) => r.served.includes(x));
    await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    r.shot = `shots/HASH_${vp}.png`; await page.screenshot({ path: `${a.out}/${r.shot}` });
  } catch (e) { r.error = String(e.message).split('\n')[0]; }
  Object.assign(r, log);
  r.rag = !r.error && r.hashMatch && !log.consoleErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  res.rows.push(r); res.save(); await context.close();
}
await browser.close(); process.exit(res.rows.some((r) => r.rag !== 'PASS') ? 1 : 0);
