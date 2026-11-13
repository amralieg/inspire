// Read-only probe: after Start use case MVP, print the Build page headings, step labels and first screen text (no writes).
import { openSession } from './lib.mjs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: true, outDir: '/tmp/kw_probe' });
const { page } = s;
await page.goto(APP + '#/build/5199055717730997259/N06-U06', { waitUntil: 'networkidle' });
await page.waitForTimeout(6000);
const snap = await page.locator('main').first().ariaSnapshot();
const keep = snap.split('\n').filter((l) => /heading|button|combobox|tab |tab"|checkbox|radio|link|textbox|region/.test(l) && !/Meets your quality bar|Value not measured|use cases live|Build summary/.test(l));
console.log('URL', page.url());
console.log(keep.slice(0, 90).join('\n'));
await page.screenshot({ path: '/tmp/kw_probe/build_n06u06.png' });
await s.close();
