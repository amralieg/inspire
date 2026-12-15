// C84 walkdevG: served asset names and the defaults endpoint of the installed App.
import * as lib from './walklib.mjs';
const a = lib.args(); const res = lib.results(a.out, { walk: 'walkdevG3' });
const browser = await lib.launch(); const { context, page, log } = await lib.openContext(browser, { viewport: 'desktop' });
await page.goto(lib.APP + '/', { waitUntil: 'domcontentloaded' }); await lib.settle(page, 3000);
const srcs = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => e.src || e.href));
const d = await page.request.get(lib.APP + '/api/defaults'); const body = await d.text();
console.log('ASSETS', JSON.stringify(srcs.map((s) => s.split('/').slice(-2).join('/'))));
console.log('DEFAULTS', d.status(), body.slice(0, 500).replace(/"[^"]*token[^"]*":"[^"]*"/gi, ''));
console.log('bad', log.badResponses.join(','), 'con', log.consoleErrors.length);
res.save(); await browser.close();
