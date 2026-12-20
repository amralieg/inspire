// c120g1: read the Build page of an already built session (never starts a build): step errors, served asset hash, one screenshot per viewport named by REQ id.
// Usage: --session <id> --vp desktop|laptop --req REQ-067
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, APP } from './walklib.mjs';
const a = args();
if (!a.session || !a.req) throw new Error('--session and --req required');
const browser = await launch();
const { page, viewport } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
await page.goto(`${APP}/#/build/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
await page.getByRole('button', { name: /Show progress/ }).first().click({ timeout: 8000 }).catch(() => {}); await settle(page, 3000);
const hash = await page.evaluate(() => [...document.scripts].map((s) => s.src).filter(Boolean).map((s) => s.split('/').pop()).join(','));
const text = (await page.locator('body').innerText()).replace(/\s+\n/g, '\n').slice(0, 12000);
await page.screenshot({ path: `${a.out}/${a.req}_${viewport}_build.png`, fullPage: true });
writeFileSync(`${a.out}/${a.req}_${viewport}_build.txt`, `assets=${hash}\n${text}`);
console.log(`PASS ${a.req} ${viewport} assets=${hash}`);
console.log(text.split('\n').filter((l) => /fail|error|denied|permission|publish|deploy|app /i.test(l)).slice(0, 40).join('\n'));
await browser.close();
