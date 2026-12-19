// Diagnostic: dump the Build page text of a failed MVP build (REQ-331/346 evidence). Args: --session ID --uc TITLE
import { args, launch, openContext, settle, APP } from './walklib.mjs';
import { writeFileSync } from 'node:fs';
const a = args(); const browser = await launch();
const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded' }); await settle(page, 5000);
const links = await page.locator('a[href*="/build/"]').evaluateAll((e) => e.map((x) => x.getAttribute('href')));
let out = `links=${JSON.stringify(links)}\n`;
const btn = page.getByRole('button', { name: /Rebuild MVP|View build|Build page/ }).first();
out += `rebuild buttons=${await page.getByRole('button', { name: /Rebuild MVP/ }).count()}\n`;
for (const h of [`#/build/${a.session}/${a.uc || 'AI043UC001'}`]) { await page.goto(`${APP}/${h}`); await settle(page, 6000); out += `\n--- ${h}\n` + (await page.locator('body').innerText()).slice(0, 6000); }
writeFileSync(`${a.out}/builddiag.txt`, out); console.log(out.slice(0, 3000)); await browser.close();
