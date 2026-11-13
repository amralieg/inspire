// Step 2 driver: fresh Discover through the App on samples.bakehouse, one browser process.
import { openSession } from './lib.mjs';
import { writeFileSync, appendFileSync } from 'node:fs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com/';
const out = '<MAC_HOME>/claude/inspire/kwalk/runs/happy_path';
const log = (m) => { const l = `${new Date().toISOString()} ${m}`; console.log(l); appendFileSync(`${out}/s2b_log.txt`, l + '\n'); };
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: false, outDir: out });
const p = s.page;
const apiLog = [];
p.on('response', (r) => { const u = r.url(); if (u.includes('/api/')) apiLog.push(`${new Date().toISOString()} ${r.request().method()} ${new URL(u).pathname} ${r.status()}`); });
const shot = (n) => p.screenshot({ path: `${out}/s2b_${n}.png` });
try {
  await p.goto(APP, { waitUntil: 'networkidle' });
  await p.waitForTimeout(4000);
  log('start page loaded; pageErrors=' + JSON.stringify(s.pageErrors));
  await shot('01_start');
  await p.getByRole('button', { name: 'Get Started' }).first().click();
  await p.waitForTimeout(4000);
  await p.getByRole('button', { name: /I have data in Unity Catalog/ }).first().click();
  await p.waitForTimeout(4000);
  await p.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Happy path bakehouse 2');
  await p.getByRole('button', { name: 'inspire_kinds_rc7', exact: true }).filter({ visible: true }).first().click();
  await p.waitForTimeout(3000);
  await p.getByRole('button', { name: 'walk_rc7e', exact: true }).filter({ visible: true }).first().click();
  await p.waitForTimeout(3000);
  for (const t of ['bakehouse_sales_transactions', 'bakehouse_sales_franchises', 'bakehouse_sales_customers']) {
    await p.getByRole('button', { name: new RegExp(t) }).filter({ visible: true }).first().click();
    await p.waitForTimeout(1500);
    log('picked table ' + t);
  }
  await shot('02_tables_picked');
  log('form body: ' + (await p.locator('body').innerText()).slice(0, 600).replace(/\n/g, ' | '));
  await p.getByRole('button', { name: 'Get Started' }).last().click();
  log('submitted Get Started');
  await p.waitForTimeout(15000);
  await shot('03_after_submit');
  log('after submit: ' + (await p.locator('body').innerText()).slice(0, 800).replace(/\n/g, ' | '));
} catch (e) {
  log('FAILED ' + String(e.message).split('\n')[0]);
  await shot('FAIL');
}
log('api: ' + apiLog.slice(-40).join(' ;; '));
log('pageErrors=' + JSON.stringify(s.pageErrors) + ' blocked=' + JSON.stringify(s.blocked));
await s.close();
