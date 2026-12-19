// c104w87c1r4 probe: open the Review page of a finished Discover session at both viewports, list use-case rows and their buttons, one screenshot per viewport.
// Usage: --session ID
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'c104w87c1', phase: 'probe' });
const browser = await launch();
for (const vp of ['desktop', 'laptop']) {
  const { page, log, context } = await openContext(browser, { viewport: vp, theme: 'light' });
  const m = mark(log); const r = { id: `PROBE_${vp}`, steps: [] };
  try {
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
    r.rows = await page.getByRole('checkbox', { name: /^Select / }).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    r.buttons = [...new Set(await page.getByRole('button').allInnerTexts())].slice(0, 40);
    r.pass = true;
  } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); r.pass = false; }
  r.shot = `shots/${r.id}.png`; await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
  r.text = (await page.locator('body').innerText().catch(() => '')).replace(/\n+/g, ' / ').slice(0, 800);
  r.log = since(log, m); res.rows.push(r); res.save(); await context.close();
}
await browser.close(); res.save();
