// rc10a MVP lane: read-only wizard exploration. Prints the wizard text at the first screen. Does not click Build.
import { openSession } from './lib.mjs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com';
const UC = process.argv[2] || 'N06-U06';
const OUT = '<MAC_HOME>/claude/inspire/kwalk/runs/rc10a_mvp';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: false, outDir: OUT });
const { page } = s;
await page.goto(`${APP}/#/build/5199055717730997259/${UC}`, { waitUntil: 'networkidle' });
await page.waitForTimeout(5000);
await page.getByRole('button', { name: /Start Use Case MVP with Genie/ }).first().click();
await page.waitForTimeout(8000);
const body = await page.locator('body').innerText();
console.log('URL', page.url());
console.log(body.slice(0, 5000));
await page.screenshot({ path: `${OUT}/explore_${UC}.png` });
console.log('PAGE ERRORS', s.pageErrors);
await s.close();
