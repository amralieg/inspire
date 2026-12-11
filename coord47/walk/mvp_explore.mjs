// Read-only: open Review of the session, dump use case rows + buttons. Presses nothing that submits.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const res = results(out, { walk: 'mvp_explore' });
const browser = await launch(); const { page } = await openContext(browser, {});
await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded' }); await settle(page, 8000);
for (let k = 0; k < 5; k++) { await page.mouse.wheel(0, 4000); await page.waitForTimeout(800); }
await page.screenshot({ path: `${out}/shots/X_review.png` });
writeFileSync(`${out}/review_text.txt`, await page.locator('body').innerText());
writeFileSync(`${out}/review_buttons.txt`, (await page.evaluate(() => [...document.querySelectorAll('button,a,[role=tab]')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.disabled ? 'DIS' : ''}|${(e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 120)}`))).join('\n'));
res.save(); await browser.close();
