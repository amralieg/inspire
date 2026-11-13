import { openSession } from './lib.mjs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: true, outDir: '/tmp/rc10a_x' });
const { page } = s;
await page.goto(`${APP}/#/build/5199055717730997259/N01-U01`, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForTimeout(12000);
const btns = await page.getByRole('button').allInnerTexts();
console.log(btns.filter(t => /Start|Build|Use Case|Open|Try|Rebuild/i.test(t)).slice(0, 20).join('\n---\n'));
await s.close();
