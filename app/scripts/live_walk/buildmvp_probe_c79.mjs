// Probe (read only): open Review of a finished run, click Build MVP on the first use case, step through the wizard without submitting; record each step's text and buttons. Args: --session ID --out DIR
import { args, APP, launch, openContext, settle } from './walklib.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const a = args(); mkdirSync(`${a.out}/shots`, { recursive: true });
const browser = await launch();
const { page, log } = await openContext(browser, { viewport: 'desktop' });
const steps = [];
try {
  await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
  const b = page.getByRole('button', { name: /Build MVP/ }).first();
  steps.push({ step: 'review', buttons: await page.getByRole('button', { name: /Build MVP/ }).count() });
  await b.click(); await settle(page, 4000);
  const dlg = page.locator('[role=dialog]');
  for (let k = 0; k < 14; k++) {
    for (let w = 0; w < 40 && /Loading the/.test(await page.locator('body').innerText().catch(() => '')); w++) await page.waitForTimeout(3000);
    const txt = (await dlg.first().innerText().catch(() => page.locator('body').innerText())).replace(/\n+/g, ' / ').slice(0, 1200);
    const btns = await (await dlg.count() ? dlg : page).getByRole('button').allInnerTexts().catch(() => []);
    steps.push({ step: k, txt, btns: btns.slice(0, 20) });
    await page.screenshot({ path: `${a.out}/shots/step${k}.png` }).catch(() => {});
    const next = (await dlg.count() ? dlg : page).getByRole('button', { name: /^Next/ }).first();
    for (let w = 0; w < 40 && (await next.count()) && (await next.isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
    if (!(await next.count()) || (await next.isDisabled().catch(() => true))) break;
    await next.click(); await page.waitForTimeout(3000);
  }
} catch (e) { steps.push({ error: String(e.message).slice(0, 400) }); }
writeFileSync(`${a.out}/results.json`, JSON.stringify({ steps, log }, null, 1));
await browser.close();
console.log('probe done', steps.length);
