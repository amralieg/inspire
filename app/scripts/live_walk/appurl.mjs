// REQ-1157: read the generated App URL from the Open MVP page of one use case (read-only: never starts a build). Usage: --session <id> --uc-id <AI...UC...> --vp desktop|laptop
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';

const a = args();
if (!a.session || !a['uc-id']) throw new Error('--session and --uc-id required');
const res = results(a.out, { walk: 'appurl', session: a.session });
const browser = await launch();
const { page } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
await page.goto(`${APP}/#/build/${a.session}/${a['uc-id']}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await settle(page, 6000);
const links = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((e) => ({ text: (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 40), href: e.href })).filter((l) => /^https?:/.test(l.href)));
res.meta = { links: links.filter((l) => !l.href.startsWith(APP) || /databricksapps|\/apps\//.test(l.href)) };
res.rows.push({ id: 'U01_app_url', title: 'Open MVP page exposes the generated App link', rag: res.meta.links.length ? 'PASS' : 'FAIL' });
res.save();
await browser.close();
