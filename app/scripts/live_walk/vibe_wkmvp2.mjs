// wkmvp2sr13 REQ-214: on the built MVP page of the Inspire App add the vibe "bar chart + filter" and press Rebuild; the rebuild is long, so this only starts it and records what the page said.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'vibe-wkmvp2' });
const browser = await launch();
const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(`${APP}/#/build/${a.session}/AI001UC011`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await settle(page, 8000);
await page.getByRole('button', { name: /Add or change features/ }).first().click(); await settle(page, 3000);
const box = page.locator('textarea').last();
await box.fill('Add a bar chart of total amount by payment method on the App screen, and a filter on payment method');
const pending = await page.getByText(/Take it out/).count(); if (!pending) { await page.getByRole('button', { name: 'Add vibe' }).first().click(); await settle(page, 4000); }
const afterAdd = (await page.locator('[role=dialog]').last().innerText().catch(() => '')).replace(/\n+/g, ' / ').slice(0, 1500);
await page.getByRole('button', { name: /^Rebuild with \d+ vibe/ }).first().click().catch(() => {}); await settle(page, 6000);
const afterRebuild = (await page.locator('body').innerText()).replace(/\n+/g, ' / ');
res.meta = { afterAdd, afterRebuild: afterRebuild.slice(0, 1500), buttons: (await page.getByRole('button').allInnerTexts()).map((b) => b.replace(/\n+/g, ' ').slice(0, 40)).slice(-12) };
await page.screenshot({ path: `${a.out}/shots/vibe_started.png` }).catch(() => {});
res.save(); console.log(JSON.stringify(res.meta).slice(0, 2000)); await browser.close();
