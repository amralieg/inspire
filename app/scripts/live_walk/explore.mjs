// Read-only exploration of a finished session: dumps headings, tabs, buttons, svg/canvas counts per page, one shot per page and viewport.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session;
const res = results(out, { walk: 'explore', session }); const browser = await launch();
const pages = (a.pages || 'review,monitor,run').split(',');
for (const vp of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport: vp, theme: 'light' });
  const { page, log } = ctx;
  for (const p of pages) {
    const m = mark(log);
    const url = p === 'review' ? `${APP}/#/review/${session}` : p === 'monitor' ? `${APP}/#/monitor/${session}` : `${APP}/#/${p}`;
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
    const info = await page.evaluate(() => ({
      h: [...document.querySelectorAll('h1,h2,h3')].map((e) => e.innerText.trim()).slice(0, 40),
      tabs: [...document.querySelectorAll('[role=tab]')].map((e) => e.innerText.trim()),
      btns: [...new Set([...document.querySelectorAll('button')].map((e) => (e.getAttribute('aria-label') || e.innerText).trim().replace(/\s+/g, ' ').slice(0, 40)).filter(Boolean))].slice(0, 80),
      svg: document.querySelectorAll('svg').length, canvas: document.querySelectorAll('canvas').length, iframes: document.querySelectorAll('iframe').length,
      text: document.body.innerText.slice(0, 1800),
    }));
    const id = `${p}_${vp}`; await page.screenshot({ path: `${out}/shots/${id}.png` });
    res.rows.push({ id, vp, url: page.url().replace(APP, ''), info, ...since(log, m) }); res.save();
  }
  await ctx.context.close();
}
await browser.close();
