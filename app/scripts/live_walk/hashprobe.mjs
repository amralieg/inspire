// Records the asset hashes the App serves (script and stylesheet names in the home page) so a walk can compare them with the build.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'hashprobe' });
const browser = await launch();
const { context, page, log } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await settle(page, 4000);
const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => e.getAttribute('src') || e.getAttribute('href')));
res.rows.push({ id: 'HASH', assets, consoleErrors: log.consoleErrors, badResponses: log.badResponses });
console.log('ASSETS ' + assets.join(' '));
await browser.close();
res.save();
