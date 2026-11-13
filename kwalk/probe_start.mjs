// Read-only probe: Start page, list buttons and headings that mention demo. No clicks.
import { openSession } from './lib.mjs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: true, outDir: '/tmp/kw_probe' });
const { page } = s;
await page.goto(APP + '#/run', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /02 Start/ }).click();
await page.waitForTimeout(6000);
const snap = await page.locator('main').first().ariaSnapshot();
console.log(snap.split('\n').filter((l) => /button|heading|demo|see/i.test(l)).slice(0, 40).join('\n'));
await s.close();
