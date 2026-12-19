// hz31 probe: list the run ids the Home page links to (no run is started).
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const res = results(a.out, { walk: 'hz31probe' });
const browser = await launch();
const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
await page.getByText(/^Loading your runs/).waitFor({ state: 'hidden', timeout: 120000 }).catch(() => {}); await settle(page, 3000);
const info = await page.evaluate(async () => ({
  hrefs: [...document.querySelectorAll('a[href*="review"],[data-run-id],[data-session]')].map((e) => e.getAttribute('href') || e.getAttribute('data-run-id') || e.getAttribute('data-session')).slice(0, 30),
  text: document.body.innerText.slice(0, 1500), html: [...document.querySelectorAll('[href],[data-run],[data-run-id],[data-session-id]')].map((e) => e.outerHTML.slice(0, 160)).slice(0, 25),
}));
console.log('PROBE ' + JSON.stringify(info));
res.rows.push({ id: 'probe', info }); res.save(); await browser.close();
