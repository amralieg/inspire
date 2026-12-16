// REQ-C47-004 walkc47004 R01/R02: the installed build serves its asset (sha256 prefix) and the setup wizard is skipped. Args: --out DIR
import { args, launch, openContext, settle, results, VIEWPORTS, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'c47004-install' });
const browser = await launch();
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport });
  const row = { id: `INSTALL_${viewport}`, viewport, failures: [] };
  try {
    await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    row.defaults = await page.evaluate(async () => { const r = await fetch('/api/defaults'); return { status: r.status, body: await r.json().catch(() => null) }; });
    row.asset = await page.evaluate(async () => {
      const src = [...document.querySelectorAll('script[src]')].map((s) => s.getAttribute('src')).find((s) => /index-.*\.js/.test(s));
      const buf = await (await fetch(src)).arrayBuffer();
      const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map((b) => b.toString(16).padStart(2, '0')).join('');
      return { src, sha256: h };
    });
    if (row.defaults.body?.envSkipsSetupWizard !== true) row.failures.push('envSkipsSetupWizard is not true');
    await page.screenshot({ path: `${a.out}/shots/INSTALL_${viewport}.png` });
  } catch (e) { row.failures.push(String(e.message).split('\n')[0].slice(0, 300)); }
  Object.assign(row, log);
  row.rag = !row.failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  console.log(JSON.stringify({ id: row.id, rag: row.rag, failures: row.failures, asset: row.asset, skip: row.defaults?.body?.envSkipsSetupWizard, bad: log.badResponses }));
  res.rows.push(row); res.save();
  await context.close();
}
await browser.close();
