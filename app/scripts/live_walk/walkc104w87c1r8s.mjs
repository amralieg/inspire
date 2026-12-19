// c104w87c1r8s: open the built MVP of one use case from the Review list, record the Build page and the MVP App page (REQ-147 zero-result panel, REQ-204/REQ-290 state before an as-is rebuild).
// Usage: --session ID --uc "Segment Customers by Region and Tenure"
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'c104w87c1r8s', phase: 'open' });
const browser = await launch();
for (const vp of ['desktop', 'laptop']) {
  const { page, log, context } = await openContext(browser, { viewport: vp, theme: 'light' });
  const m = mark(log); const r = { id: `OPEN_${vp}`, steps: [] };
  try {
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    const cb = page.getByRole('checkbox', { name: `Select ${a.uc}`, exact: true }); await cb.waitFor({ timeout: 60000 });
    const row = page.locator('div, li, article').filter({ has: cb }).filter({ has: page.getByRole('button', { name: /Open MVP/ }) }).last();
    await row.getByRole('button', { name: /Open MVP/ }).first().click(); r.steps.push('clicked Open MVP'); await settle(page, 6000);
    r.shot = `shots/${r.id}.png`; await page.screenshot({ path: `${a.out}/${r.shot}`, fullPage: true }).catch(() => {});
    r.url = page.url();
    r.links = await page.locator('a[href]').evaluateAll((els) => els.map((e) => [e.innerText.trim().slice(0, 40), e.href]).filter((x) => /databricksapps|\/apps\//.test(x[1])).slice(0, 10));
    r.buttons = [...new Set(await page.getByRole('button').allInnerTexts())].slice(0, 60);
    r.text = (await page.locator('body').innerText().catch(() => '')).replace(/\n+/g, ' / ').slice(0, 2500);
    r.pass = true;
  } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); r.pass = false; r.text = (await page.locator('body').innerText().catch(() => '')).replace(/\n+/g, ' / ').slice(0, 800); }
  r.log = since(log, m); res.rows.push(r); res.save(); await context.close();
}
await browser.close(); res.save();
