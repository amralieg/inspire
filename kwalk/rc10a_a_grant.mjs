// rc10a: MVP-A App-SP access refusal. Uses the App's own "Let Inspire read these tables" action only (approved: walk_rc7e.*).
import { openSession } from './lib.mjs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com';
const OUT = '<MAC_HOME>/claude/inspire/kwalk/runs/rc10a_mvp';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: false, outDir: OUT });
const { page } = s;
await page.goto(`${APP}/#/build/5199055717730997259/N06-U06`, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForTimeout(12000);
await page.getByPlaceholder(/Search by name/i).fill('Set hourly vehicle counts');
await page.waitForTimeout(2500);
await page.getByRole('button', { name: /Set hourly vehicle counts/i }).filter({ visible: true }).first().click({ timeout: 30000 });
await page.waitForTimeout(4000);
const names = await page.getByRole('button').allInnerTexts();
console.log('grant-like buttons:', names.filter(t => /Let Inspire|Grant|read these/i.test(t)).slice(0,5));
const btn = page.getByRole('button', { name: /Let Inspire read these tables|Grant access/i }).filter({ visible: true }).first();
console.log('count', await page.getByRole('button', { name: /Let Inspire read these tables|Grant access/i }).filter({ visible: true }).count());
if (await btn.count()) { await btn.click({ timeout: 30000 }); await page.waitForTimeout(10000); }
await page.screenshot({ path: `${OUT}/a_grant.png` });
const body = await page.locator('body').innerText();
const i = body.search(/Let Inspire|Grant|read these|can read/i);
console.log(body.slice(Math.max(0,i-100), Math.max(0,i)+400).replace(/\n+/g,' | '));
await s.close();
