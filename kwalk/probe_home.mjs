// Read-only probe: Home page, to find the showcase (demo) picker control. No clicks that write.
import { openSession } from './lib.mjs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: true, outDir: '/tmp/kw_probe' });
const { page } = s;
await page.goto(APP + '#/landing', { waitUntil: 'networkidle' });
await page.waitForTimeout(5000);
const snap = await page.locator('body').ariaSnapshot();
console.log(snap.split('\n').filter((l) => /heading|button|combobox|link|option|tab|demo|showcase|nyc|taxi|kinds|retail|bake/i.test(l)).slice(0, 80).join('\n'));
await s.close();
