// Read-only probe (REQ-483): state of the Build MVP buttons on the Review list. Args: --out dir --session id
import { writeFileSync, mkdirSync } from 'node:fs';
import { args, launch, openContext, settle, APP } from './walklib.mjs';
const a = args(); mkdirSync(a.out, { recursive: true });
const browser = await launch();
const { page } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
const info = await page.evaluate(() => {
  const btns = [...document.querySelectorAll('button')].filter((b) => /MVP|Building/.test(b.innerText));
  const labels = [...document.querySelectorAll('input[type=checkbox][aria-label^="Select "]')].map((c) => c.getAttribute('aria-label'));
  return { buttons: btns.map((b) => ({ text: b.innerText, disabled: b.disabled, rect: b.getBoundingClientRect().toJSON() })), labels, body: document.body.innerText.replace(/\n+/g, ' / ').slice(0, 1500), firstRowHtml: btns[0] ? btns[0].parentElement.parentElement.outerHTML.slice(0, 1500) : '' };
});
const uc = a.uc || 'Win Back Lapsing Customers';
const row = page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${uc}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Build MVP|Open MVP|Building|Rebuild MVP/ }) });
info.rowMatches = await row.count();
info.ucCheckbox = await page.getByRole('checkbox', { name: `Select ${uc}`, exact: true }).count();
try { await row.last().getByRole('button', { name: /^(Re)?build MVP/i }).first().click({ timeout: 15000 }); info.click = 'ok'; await page.waitForTimeout(3000); info.dialog = await page.locator('[role=dialog]').count(); } catch (e) { info.click = String(e.message).slice(0, 1500); }
writeFileSync(`${a.out}/probe.json`, JSON.stringify(info, null, 1));
await page.screenshot({ path: `${a.out}/probe.png` });
await browser.close(); console.log('done', info.rowMatches, info.ucCheckbox, info.buttons.length);
