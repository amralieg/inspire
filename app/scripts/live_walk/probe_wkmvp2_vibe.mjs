// Probe (wkmvp2sr13): open "Add or change features" on the built MVP page of the Inspire App and dump the dialog.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'probe-wkmvp2-vibe' });
const browser = await launch();
const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(`${APP}/#/build/${a.session}/AI001UC011`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await settle(page, 8000);
await page.getByRole('button', { name: /Add or change features/ }).first().click(); await settle(page, 4000);
res.meta = { buttons: (await page.getByRole('button').allInnerTexts()).map((b) => b.replace(/\n+/g, ' ').slice(0, 50)), inputs: await page.locator('input,textarea').evaluateAll((es) => es.map((e) => e.getAttribute('placeholder') || e.getAttribute('aria-label') || e.type)), dialog: (await page.locator('[role=dialog]').last().innerText().catch(() => 'none')).replace(/\n+/g, ' / ').slice(0, 2500) };
await page.screenshot({ path: `${a.out}/shots/probe_vibe.png` }).catch(() => {});
res.save(); console.log(JSON.stringify(res.meta).slice(0, 2500)); await browser.close();
