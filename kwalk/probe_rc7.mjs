// Read-only probe of the rc.7 App. Opens Review, waits for the list, then opens the first use case's MVP wizard (no writes). Snapshots only.
import { openSession } from './lib.mjs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: true, outDir: '/tmp/kw_probe' });
const { page } = s;
await page.goto(APP + '#/run', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /04 Review/ }).click();
await page.getByRole('button', { name: /Start use case MVP/ }).first().waitFor({ timeout: 90000 });
console.log('--- REVIEW MAIN (first 60 lines)');
console.log((await page.locator('main').first().ariaSnapshot()).split('\n').slice(0, 60).join('\n'));
await page.getByRole('button', { name: /Start use case MVP/ }).first().click();
await page.waitForTimeout(5000);
console.log('--- AFTER START (url ' + page.url() + ')');
console.log((await page.locator('main').first().ariaSnapshot()).split('\n').slice(0, 70).join('\n'));
await page.screenshot({ path: '/tmp/kw_probe/after_start.png' });
await s.close();
