// walkgen phase 1: on a finished Discover session, Build MVP for the first use case through the wizard; dump every step.
// --session ID --out DIR [--vp desktop]. Prints MVP_STARTED when the final button was clicked.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session; const vp = a.vp || 'desktop';
const browser = await launch();
const { page, log } = await openContext(browser, { viewport: vp });
const dlg = page.locator('[role=dialog]');
const dump = async (n) => {
  const t = await dlg.first().innerText().catch(() => ''); writeFileSync(`${out}/step${n}.txt`, t);
  const c = await dlg.first().evaluate((d) => [...d.querySelectorAll('button,input,select,[role=radio],[role=checkbox]')].map((e) => `${e.tagName}|${e.getAttribute('role') || e.type || ''}|${(e.getAttribute('aria-label') || e.innerText || e.value || '').trim().slice(0, 70)}|dis=${e.disabled}`)).catch(() => []);
  writeFileSync(`${out}/step${n}_controls.txt`, c.join('\n'));
  await page.screenshot({ path: `${out}/step${n}.png` }).catch(() => {});
};
await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
const pick = page.getByRole('checkbox', { name: /^Select .*Detect Unusual Ticket Spikes Per Account/ });
await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
if (await pick.count()) { for (const c of await page.getByRole('checkbox', { name: /^Select / }).all()) if (await c.isChecked().catch(() => false)) await c.click(); await pick.first().click(); }
const b = page.getByRole('button', { name: /Build MVP/ }).first(); await b.waitFor({ timeout: 30000 });
await b.click(); await dlg.first().waitFor({ timeout: 30000 }); await page.waitForTimeout(2500);
let started = false;
for (let k = 0; k < 16 && !started; k++) {
  for (const o of ['dashboard', 'alert']) { // REQ-634: the MVP is built with Dashboard and Alert on
    const c = dlg.locator(`[data-output-card="${o}"]`);
    if (await c.count() && (await c.first().getAttribute('aria-checked')) !== 'true' && !(await c.first().isDisabled())) { await c.first().click(); await page.waitForTimeout(1500); }
  }
  const em = dlg.locator('input:not([type=checkbox])'); // an alert needs a recipient: Next stays blocked without one
  if (await dlg.locator('[data-output-card="alert"]').count() && await em.count() && !(await em.first().inputValue().catch(() => 'x'))) { await em.first().fill(a['alert-email']); await page.waitForTimeout(800); }
  await dump(k);
  const fin = dlg.getByRole('button', { name: /^All Good, Build it Now$/ });
  if (await fin.count()) {
    // REQ-634: a use case already built at this version leaves Build disabled ("Nothing changed since version N") until "Rebuild as is" is ticked.
    const rb = dlg.getByRole('checkbox', { name: /Rebuild as is/ });
    if (await fin.first().isDisabled().catch(() => false) && await rb.count() && !(await rb.first().isChecked().catch(() => true))) { await dump('prerebuild'); await rb.first().check(); await page.waitForTimeout(1500); }
    for (let w = 0; w < 60 && (await fin.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
    if (await fin.first().isDisabled().catch(() => false)) { await dump('blocked'); throw new Error('BUILD BUTTON DISABLED: ' + (await dlg.first().innerText().catch(() => '')).split('\n').filter((l) => /cannot|needs access|blocked|not allowed/i.test(l)).join(' | ')); }
    await fin.first().click(); started = true; await page.waitForTimeout(8000); await dump('final'); break;
  }
  const ca = dlg.getByRole('button', { name: /^Check again$/ }); if (await ca.count()) { await ca.first().click().catch(() => {}); await page.waitForTimeout(8000); await dump(k + 'b'); }
  for (let w = 0; w < 100 && (await dlg.getByRole('button', { name: /^Checking the data/ }).count()); w++) await page.waitForTimeout(3000); // the data check can take minutes: its button is not Next yet
  for (let w = 0; w < 60 && !(await dlg.getByRole('button', { name: /^(Next|All Good, Build it Now|Checking the data)/ }).count()); w++) await page.waitForTimeout(3000); // the wizard loads its steps first
  const n = dlg.getByRole('button', { name: /^Next/ });
  for (let w = 0; w < 60 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
  if (!(await n.count())) { for (let w = 0; w < 60 && !(await fin.count()); w++) await page.waitForTimeout(3000); if (await fin.count()) { k--; continue; } console.log('NO NEXT at step', k); break; }
  await n.first().click(); await page.waitForTimeout(3000);
}
console.log(started ? 'MVP_STARTED' : 'MVP_NOT_STARTED', JSON.stringify({ con: log.consoleErrors, bad: log.badResponses }));
writeFileSync(`${out}/build.json`, JSON.stringify({ started, ...log, url: page.url() }));
await browser.close();
