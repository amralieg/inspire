// REQ-374 live read: open the Review page of a finished Discover session at both viewports, dump every use case title and the page text,
// record whether a use case on a constant-measure table is dropped or flagged with a data fact. Usage: --session <id> [--measure unit_price]
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { writeFileSync } from 'node:fs';
const a = args(); const out = a.out; const session = a.session;
if (!session) throw new Error('--session required');
const measure = a.measure || 'unit_price';
const res = results(out, { walk: 'review374', session });
const browser = await launch();
for (const vp of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport: vp, theme: 'light' });
  const { page, log, viewport, theme } = ctx; const m = mark(log);
  const r = { id: `REQ-374_${vp}`, viewport, theme };
  try {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
    r.titles = await page.getByRole('checkbox', { name: /^Select / }).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    const text = await page.evaluate(() => document.body.innerText);
    writeFileSync(`${out}/review_text_${vp}.txt`, text);
    r.mentionsMeasure = (text.match(new RegExp(measure.replace('_', '[_ ]?'), 'ig')) || []).length;
    r.mentionsProductSales = (text.match(/product_sales|product sales/ig) || []).length;
    r.priceTitles = r.titles.filter((t) => /pric/i.test(t));
    r.factLines = text.split('\n').filter((l) => /constant|never varies|does not vary|single value|no variation|one value/i.test(l)).slice(0, 10);
  } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  r.shot = `shots/REQ-374_${vp}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m));
  r.rag = r.error || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : 'AMBER';
  res.rows.push(r); res.save();
}
await browser.close();
