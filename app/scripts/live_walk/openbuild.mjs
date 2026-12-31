// REQ-595: open the Build page of one session so the history read records an ended (stopped) build as failed. Usage: --session <id>
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'openbuild', session: a.session });
const browser = await launch();
const ctx = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const { page } = ctx;
await page.goto(`${APP}/#/build/${a.session}`, { waitUntil: 'domcontentloaded' }); await settle(page, 20000);
res.meta = { text: (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 1500) };
await page.screenshot({ path: `${a.out}/shots/openbuild.png` }).catch(() => {});
res.save(); await browser.close();
