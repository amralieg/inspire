// Probe: use cases on a review page and the label of each value button. Usage: --session <run id>
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, APP, settle } from './walklib.mjs';
const a = args(); const browser = await launch(); const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 10000);
const out = { url: page.url().replace(APP, '') };
out.checkboxes = await page.getByRole('checkbox').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
out.buttons = await page.getByRole('button').evaluateAll((els) => els.map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 60)).filter(Boolean));
out.text = (await page.locator('body').innerText()).slice(0, 2500);
writeFileSync(`${a.out}/probe_uc.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out).slice(0, 1500));
await browser.close();
