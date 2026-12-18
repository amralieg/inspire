// wkmvp2sr15 REQ-214: on the served v2 MVP App (WALK_APP) open the Screen tab and check the vibe result: a bar chart of total amount by payment method plus a payment_method filter.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'v2screen' });
res.meta = {};
const browser = await launch();
for (const viewport of a.vp ? [a.vp] : ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport, theme: 'light' });
  const m = mark(log); const r = { id: `REQ-214_${viewport}`, title: 'A vibe that adds a bar chart and a filter is served', viewport, rag: 'PASS', shot: `shots/REQ-214_${viewport}_light.png` };
  try {
    await page.goto(`${APP}/#/ai001uc011`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
    await page.getByRole('button', { name: 'Screen', exact: true }).first().click(); await settle(page, 6000);
    r.workUrl = page.url();
    await page.goto(`${APP}/#/ai001uc011/explore`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 8000);
    r.url = page.url();
    for (let y = 0; y < 8; y++) { await page.mouse.wheel(0, 900); await page.waitForTimeout(700); }
    await settle(page, 3000);
    r.headings = await page.locator('h1,h2,h3,h4').allInnerTexts();
    r.fullBody = (await page.locator('body').innerText()).replace(/\n+/g, ' / ');
    r.chart = await page.locator('.recharts-bar, .recharts-surface, svg.recharts-surface, canvas, [role=img]').count();
    r.barRects = await page.locator('.recharts-bar-rectangle, .recharts-rectangle, svg rect').count();
    r.filterControls = await page.locator('select, [role=combobox], [aria-label*=ilter i], input[placeholder*=ilter i]').count();
    r.body = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 900);
    r.filterMentionsPayment = /payment[ _]method/i.test(r.body);
    r.chartTitle = /Total amount by payment method/i.test(r.fullBody);
    const fails = [];
    if (!r.chart && !r.barRects) fails.push('no chart element on the Screen tab');
    if (!r.filterControls) fails.push('no filter control on the Screen tab');
    if (!r.filterMentionsPayment) fails.push('page text does not mention payment method');
    if (fails.length) { r.rag = 'FAIL'; r.cause = fails.join('; '); }
  } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); r.rag = 'FAIL'; }
  await page.screenshot({ path: `${a.out}/${r.shot}`, fullPage: false }).catch(() => {});
  Object.assign(r, since(log, m));
  if (r.consoleErrors.length || r.pageErrors.length || r.badResponses.length) r.rag = 'FAIL';
  res.rows.push(r); res.save(); console.log(r.rag, r.id, r.cause || '', JSON.stringify({ chart: r.chart, bars: r.barRects, filters: r.filterControls }));
}
await browser.close();
