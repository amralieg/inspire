import { openSession } from './lib.mjs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: false, outDir: '/tmp/rc10a_x' });
const { page } = s;
await page.goto(`${APP}/#/build/5199055717730997259/N06-U06`, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForTimeout(12000);
await page.getByRole('button', { name: /Start Use Case MVP with Genie/ }).first().click({ timeout: 60000 });
await page.waitForTimeout(6000);
for (const [a, b] of [['check:x', 0]]) {}
const cbs = page.getByRole('checkbox', { name: 'App' }).filter({ visible: true }).first();
await cbs.click({ force: true }).catch(() => {});
await page.getByRole('button', { name: 'Next', exact: true }).filter({ visible: true }).first().click();
await page.waitForTimeout(2000);
await page.getByText('Change', { exact: true }).filter({ visible: true }).first().click();
await page.waitForTimeout(3000);
await page.getByPlaceholder('catalog.schema.table').filter({ visible: true }).first().fill('inspire_kinds_rc7.walk_rc7e.nyctaxi_trips');
await page.getByRole('button', { name: 'Use this table', exact: true }).filter({ visible: true }).first().click();
await page.waitForTimeout(5000);
await page.getByRole('button', { name: 'Back', exact: true }).filter({ visible: true }).first().click();
await page.waitForTimeout(1500);
for (let i = 0; i < 4; i++) { await page.getByRole('button', { name: 'Next', exact: true }).filter({ visible: true }).first().click(); await page.waitForTimeout(2500); }
const opts = await page.evaluate(() => [...document.querySelectorAll('select')].filter(s => s.offsetParent).map(s => ({ n: s.options.length, sel: s.value, opts: [...s.options].map(o => [o.value, o.text]) })));
console.log(JSON.stringify(opts).slice(0, 2000));
await s.close();
