// c113f3r2 probe: served hash, home text, links and buttons of the Inspire App at both viewports (read-only).
import { args, launch, openContext, settle, results } from './walklib.mjs';
import { servedAssets } from './rowwalk.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'c113f3r2-probe' });
const browser = await launch();
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport });
  const row = { viewport };
  try {
    await page.goto(process.env.WALK_APP + (a.route || '/'), { waitUntil: 'domcontentloaded', timeout: 60000 });
    await settle(page, 4000);
    row.served = await servedAssets(page);
    row.url = page.url();
    row.text = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 2500);
    row.links = await page.locator('a[href]').evaluateAll((l) => l.map((e) => `${e.getAttribute('href')}|${e.innerText.trim().slice(0, 40)}`).slice(0, 80));
    row.buttons = await page.locator('button,[role=button],[role=combobox],select').evaluateAll((l) => l.map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 40)).slice(0, 80));
    await page.screenshot({ path: `${out}/shots/probe_${viewport}.png` });
  } catch (e) { row.error = String(e.message).slice(0, 300); }
  Object.assign(row, log);
  console.log(JSON.stringify(row).slice(0, 6000));
  res.rows.push(row); await context.close();
}
await browser.close(); res.save();
