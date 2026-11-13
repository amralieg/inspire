// Read-only probe: opens the wizard for N06-U06 (click "Start Use Case MVP with Genie"), prints the step headings. No submit, no save.
import { openSession } from './lib.mjs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: true, outDir: '/tmp/kw_probe' });
const { page } = s;
await page.goto(APP + '#/build/5199055717730997259/N06-U06', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /Start Use Case MVP with Genie/ }).first().click();
await page.waitForTimeout(8000);
console.log('URL', page.url());
const snap = await page.locator('main').first().ariaSnapshot();
console.log(snap.split('\n').filter((l) => /heading|button|tab|radio|checkbox|combobox|textbox/.test(l)).slice(0, 110).join('\n'));
await page.screenshot({ path: '/tmp/kw_probe/wizard_n06u06.png' });
await s.close();
