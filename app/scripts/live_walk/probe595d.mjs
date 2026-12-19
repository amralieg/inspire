// REQ-595d probe: list what the installed App offers (runs on the home list, build links) so a build page with Report issue can be chosen.
import { args, launch, openContext, settle, APP } from './walklib.mjs';
import { writeFileSync } from 'node:fs';
const a = args(); const browser = await launch();
const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(`${APP}/#/`, { waitUntil: 'domcontentloaded' }); await settle(page, 8000);
let out = `url=${page.url()}\nassets=${JSON.stringify(await page.locator('script[src]').evaluateAll((e) => e.map((x) => x.getAttribute('src'))))}\n`;
out += `links=${JSON.stringify(await page.locator('a[href^="#/"]').evaluateAll((e) => e.map((x) => x.getAttribute('href')).slice(0, 40)))}\n`;
out += (await page.locator('body').innerText()).slice(0, 2500);
writeFileSync(`${a.out}/probe595d.txt`, out); console.log(out.slice(0, 3500)); await browser.close();
