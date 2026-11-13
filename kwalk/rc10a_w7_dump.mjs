// W7 read-only dump: node rc10a_w7_dump.mjs <hashRoute> <tag> [chars]
import { openSession } from './lib.mjs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com';
const OUT = '<MAC_HOME>/claude/inspire/kwalk/runs/rc10a_w7';
const [route, tag, chars] = [process.argv[2], process.argv[3], Number(process.argv[4] || 4000)];
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: true, outDir: OUT });
const { page } = s;
await page.goto(APP + '/' + route, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForTimeout(Number(process.env.WAIT || 25000));
console.log('URL', page.url());
console.log((await page.locator('body').innerText()).slice(0, chars));
await page.screenshot({ path: `${OUT}/shots/${tag}.png`, fullPage: false });
console.log('BLOCKED', s.blocked.length, 'PAGEERR', JSON.stringify(s.pageErrors.slice(0, 3)));
await s.close();
