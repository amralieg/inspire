// Probe (wkmvp2sr13): open the delivered MVP App (WALK_APP = the MVP App) and list its screens, so REQ-214/269/330/331 can be walked there.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'probe-wkmvp2-mvpapp' });
const browser = await launch();
const { page, log } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const resp = await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await settle(page, 10000);
const dump = async () => ({ url: page.url(), status: resp && resp.status(), buttons: (await page.getByRole('button').allInnerTexts()).map((b) => b.replace(/\n+/g, ' ').slice(0, 50)), links: await page.locator('a[href]').evaluateAll((es) => es.map((e) => (e.innerText || '').trim().slice(0, 40) + ' -> ' + e.getAttribute('href'))), inputs: await page.locator('input,textarea').evaluateAll((es) => es.map((e) => (e.getAttribute('placeholder') || e.getAttribute('aria-label') || e.type))), body: (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 1800) });
res.meta = { home: await dump(), log };
await page.screenshot({ path: `${a.out}/shots/probe_mvpapp.png` }).catch(() => {});
res.save();
console.log(JSON.stringify(res.meta).slice(0, 2500));
await browser.close();
