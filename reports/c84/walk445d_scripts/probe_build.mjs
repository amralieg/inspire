// Read-only probe of the Build page: body text, visible buttons/links, screenshot. Args: --out dir --session ID
import { writeFileSync, mkdirSync } from 'node:fs';
import { args, launch, openContext, settle, APP } from './walklib.mjs';
const a = args(); mkdirSync(`${a.out}/shots`, { recursive: true });
const browser = await launch(); const { page } = await openContext(browser, { viewport: 'laptop' });
await page.goto(`${APP}/#/build/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 8000);
writeFileSync(`${a.out}/build_text.txt`, (await page.locator('body').innerText()).slice(0, 6000));
writeFileSync(`${a.out}/build_ctrls.txt`, (await page.evaluate(() => [...document.querySelectorAll('button, a, [role=tab]')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${(e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 80)}|${e.getAttribute('href') || ''}`).join('\n'))));
await page.screenshot({ path: `${a.out}/shots/build.png` });
await browser.close();
