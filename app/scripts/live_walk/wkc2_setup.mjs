// wkc2 setup check: the installed App skips the setup wizard (/api/defaults), serves the built asset hash, home loads at both viewports with no console errors or 4xx/5xx.
// Usage: --expect index-HASH.js (the main asset of the installed build)
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'wkc2-setup' });
const browser = await launch();
for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const m = mark(ctx.log);
  const row = { id: 'SETUP', viewport };
  try {
    const html = await (await ctx.context.request.get(APP + '/')).text();
    row.servedAssets = [...new Set(html.match(/assets\/[A-Za-z0-9_.-]+\.js/g) || [])];
    row.hashMatch = !!a.expect && row.servedAssets.some((s) => s.includes(String(a.expect)));
    const d = await ctx.context.request.get(APP + '/api/defaults');
    row.defaultsStatus = d.status();
    row.defaults = JSON.stringify(await d.json().catch(() => ({}))).slice(0, 600);
    await ctx.page.goto(APP + '/', { waitUntil: 'domcontentloaded' });
    await settle(ctx.page, 2500);
    row.url = ctx.page.url().replace(APP, '');
    row.wizardShown = /connect|workspace connection|setup wizard/i.test(await ctx.page.locator('body').innerText());
  } catch (e) { row.error = String(e.message).split('\n')[0].slice(0, 300); }
  await ctx.page.screenshot({ path: `${a.out}/shots/SETUP_${viewport}.png` });
  Object.assign(row, since(ctx.log, m));
  row.rag = !row.error && row.hashMatch && row.defaultsStatus === 200 && !row.wizardShown && !row.consoleErrors.length && !row.badResponses.length ? 'PASS' : 'FAIL';
  res.rows.push(row); res.save();
  await ctx.context.close();
}
await browser.close();
