// Build MVP on the first use case of a finished run: Recommended, App with Genie, Create a new App, Next, Build. Records what the page shows after Build. Args: --session ID --out DIR
import { args, APP, launch, openContext, settle } from './walklib.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const a = args(); mkdirSync(`${a.out}/shots`, { recursive: true });
const browser = await launch();
const { page, log } = await openContext(browser, { viewport: 'desktop' });
const steps = [];
const dlg = () => page.locator('[role=dialog]').first();
const shot = (n) => page.screenshot({ path: `${a.out}/shots/${n}.png` }).catch(() => {});
const next = async () => { const b = dlg().getByRole('button', { name: /^Next/ }).first(); for (let w = 0; w < 40 && await b.isDisabled().catch(() => false); w++) await page.waitForTimeout(3000); await b.click(); await page.waitForTimeout(3000); };
try {
  await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
  await page.getByRole('button', { name: /Build MVP/ }).first().click(); await settle(page, 4000);
  for (let w = 0; w < 40 && /Loading the/.test(await page.locator('body').innerText().catch(() => '')); w++) await page.waitForTimeout(3000);
  await dlg().getByText('Recommended', { exact: true }).first().click(); steps.push('Recommended'); await shot('b0'); await next();
  await dlg().getByText('App with Genie', { exact: true }).first().click(); steps.push('App with Genie'); await shot('b1'); await next();
  await dlg().getByText('Create a new App', { exact: true }).first().click(); steps.push('Create a new App'); await shot('b2');
  steps.push({ appNameField: await dlg().locator('input').evaluateAll(l => l.map(i => i.value)).catch(() => []) });
  await next(); await shot('b3');
  steps.push({ step4: (await dlg().innerText()).replace(/\n+/g, ' / ').slice(0, 2500) });
  await dlg().getByRole('button', { name: /Build it Now/ }).last().click(); steps.push('Build clicked');
  await page.waitForTimeout(15000); await shot('b4');
  steps.push({ after: (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 2500), url: page.url() });
  for (let w = 0; w < 4; w++) { await page.waitForTimeout(30000); steps.push({ poll: w, txt: (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 800) }); }
  await shot('b5');
} catch (e) { steps.push({ error: String(e.message).slice(0, 500) }); await shot('berr'); }
writeFileSync(`${a.out}/results.json`, JSON.stringify({ steps, log }, null, 1));
await browser.close();
console.log('build done', steps.length);
