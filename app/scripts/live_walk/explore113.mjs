// c113f4r2 explore: review page of a session, buttons, MVP rows (read only). --session ID
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'explore113' });
const browser = await launch();
const { page, log } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await settle(page, 8000);
await page.screenshot({ path: `${a.out}/shots/explore_review.png` });
const btn = await page.getByRole('button').allInnerTexts();
console.log('URL', page.url());
console.log('BUTTONS', JSON.stringify([...new Set(btn)].slice(0, 60)));
console.log('TEXT', (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 1500));
const open = page.getByRole('button', { name: /Open MVP/ }).first();
console.log('OPENMVP', await open.count());
if (await open.count()) { await open.click(); await settle(page, 6000); console.log('URL2', page.url()); console.log('BUTTONS2', JSON.stringify([...new Set(await page.getByRole('button').allInnerTexts())].slice(0, 60))); console.log('TEXT2', (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 2500)); await page.screenshot({ path: `${a.out}/shots/explore_mvp.png` }); }
res.rows.push({ id: 'explore', rag: 'PASS', log }); res.save();
