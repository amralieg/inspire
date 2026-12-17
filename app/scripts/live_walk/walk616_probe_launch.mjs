// REQ-616: probe the stand-alone launch page (#/launch): lists controls so a profile-save walk can be written. Never presses Get Started.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const VP = a.viewport || 'desktop';
const res = results(out, { walk: 'walk616_probe_launch', viewport: VP });
const browser = await launch(); const { page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
await page.goto(`${APP}/#/launch`, { waitUntil: 'domcontentloaded' }); await settle(page, 6000);
const info = await page.evaluate(() => ({ url: location.hash, heads: [...document.querySelectorAll('h1,h2,h3')].map((h) => h.innerText.trim().slice(0, 50)),
  buttons: [...document.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 2).map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 50)),
  fields: [...document.querySelectorAll('input,select,textarea')].map((e) => (e.getAttribute('aria-label') || e.name || e.placeholder || e.type)).slice(0, 40), text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 1500) }));
res.rows.push({ id: `${VP}_probe`, verdict: 'INFO', ...info, ...log }); res.save(); console.log(JSON.stringify(info).slice(0, 3000));
await page.screenshot({ path: `${out}/shots/${VP}_probe.png` }).catch(() => {});
await browser.close();
