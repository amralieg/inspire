// REQ-285/330 probe on a built MVP App: dumps the real routes, tabs, and the Ask Genie input element, so the walkers can use them.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const res = results(a.out, { walk: 'mvpprobe' });
const browser = await launch();
const { page, log, context } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const r = { id: 'PROBE' };
try {
  await page.goto(APP, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 8000);
  r.url = page.url();
  r.nav = await page.evaluate(() => [...document.querySelectorAll('a[href], [role=tab], button')].slice(0, 60).map((e) => `${e.tagName}|${e.getAttribute('href') || ''}|${(e.getAttribute('aria-label') || '')}|${e.innerText.trim().slice(0, 40)}`));
  r.body = (await page.locator('body').innerText()).slice(0, 1500);
  r.aside = await page.evaluate(() => [...document.querySelectorAll('aside')].map((e) => `${e.getAttribute('aria-label')}|${[...e.querySelectorAll('input,textarea')].map((i) => i.tagName + ':' + (i.getAttribute('aria-label') || i.placeholder)).join(',')}`));
  const open = page.getByRole('button', { name: /Ask Genie/ }).first();
  r.askBtn = await open.count();
  if (r.askBtn) { await open.click(); await settle(page, 2500); r.aside2 = await page.evaluate(() => [...document.querySelectorAll('aside,[role=dialog]')].map((e) => `${e.tagName}|${e.getAttribute('aria-label')}|${[...e.querySelectorAll('input,textarea')].map((i) => i.tagName + ':' + (i.getAttribute('aria-label') || i.placeholder)).join(',')}`)); }
  await page.screenshot({ path: `${a.out}/shots/PROBE.png`, fullPage: true });
} catch (e) { r.error = String(e.message).split('\n')[0]; }
Object.assign(r, log); res.rows.push(r); await context.close(); await browser.close(); res.save();
