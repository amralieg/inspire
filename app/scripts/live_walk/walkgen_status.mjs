// Dump the Review rows' MVP state (Build MVP / Building… / Open MVP) and implement API calls. --session ID --out DIR
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, APP } from './walklib.mjs';
const a = args(); const browser = await launch();
const { page, log } = await openContext(browser, { viewport: 'desktop' });
const calls = [];
page.on('response', async (r) => { const u = new URL(r.url()); if (/implement/.test(u.pathname)) calls.push(`${r.request().method()} ${u.pathname} ${r.status()} ${(await r.text().catch(() => '')).slice(0, 600)}`); });
await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 10000);
const t = await page.locator('body').innerText();
writeFileSync(`${a.out}/review.txt`, t); writeFileSync(`${a.out}/calls.txt`, calls.join('\n'));
await page.screenshot({ path: `${a.out}/review.png` });
const defs = await (await page.context().request.get(APP + '/api/defaults')).text(); writeFileSync(`${a.out}/defaults.json`, defs);
console.log('DONE', JSON.stringify(log));
await browser.close();
