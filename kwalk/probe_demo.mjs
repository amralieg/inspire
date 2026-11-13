// Read-only probe: See Demo, choose NYC Taxi Operations, list nav buttons. No writes.
import { openSession } from './lib.mjs';
import { CHECKS } from './checks.mjs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: true, outDir: '/tmp/kw_probe' });
const { page } = s;
await page.goto(APP + '#/run', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /02 Start/ }).click();
await page.waitForTimeout(3000);
await page.getByRole('button', { name: /See Demo/ }).first().click();
await page.waitForTimeout(3000);
await CHECKS.chooseDemo(page, 'NYC Taxi Operations');
await page.waitForTimeout(5000);
const snap = await page.locator('body').ariaSnapshot();
console.log(snap.split('\n').filter((l) => /button|link|tab|navigation/.test(l)).slice(0, 40).join('\n'));
await s.close();
