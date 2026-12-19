// Probe (wkmvp2sr13): open the built MVP page and list its links/buttons so the REQ-214/269/330/331 walkers can reach the delivered App and Genie.
// Usage: --session <id> --uc-id AI001UC011 --vp desktop|laptop
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'probe-wkmvp2-build', session: a.session });
const browser = await launch();
const { page } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
await page.goto(`${APP}/#/build/${a.session}/${a['uc-id'] || 'AI001UC011'}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await settle(page, 8000);
const links = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((e) => ({ t: (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 80), h: e.href })).filter((x) => !x.h.includes('#/')));
const buttons = await page.getByRole('button').allInnerTexts();
res.meta = { links, buttons: buttons.map((b) => b.replace(/\n+/g, ' ').slice(0, 60)), body: (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 3000) };
await page.screenshot({ path: `${a.out}/shots/probe_build.png` }).catch(() => {});
res.save();
console.log(JSON.stringify(res.meta).slice(0, 2500));
await browser.close();
