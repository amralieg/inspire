// W7 probe: read-only. Prints Start page text and nav, saves screenshot.
import { openSession } from './lib.mjs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com';
const OUT = '<MAC_HOME>/claude/inspire/kwalk/runs/rc10a_w7';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: true, outDir: OUT });
const { page } = s;
await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForTimeout(12000);
console.log('URL', page.url());
console.log((await page.locator('body').innerText()).slice(0, 3000));
console.log('LINKS', JSON.stringify(await page.locator('a[href], button').allInnerTexts()).slice(0, 1500));
await page.screenshot({ path: `${OUT}/shots/probe_start.png` });
console.log('BLOCKED', s.blocked, 'PAGEERR', s.pageErrors.slice(0, 3));
await s.close();
