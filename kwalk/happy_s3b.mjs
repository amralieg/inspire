// Step 3 phase A: open the wizard on the rerun's first Build card, reach "9. Review & build", log the submit buttons. Does not submit.
import { openSession } from './lib.mjs';
import { appendFileSync } from 'node:fs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com/';
const out = '<MAC_HOME>/claude/inspire/kwalk/runs/happy_path';
const log = (m) => { const l = `${new Date().toISOString()} ${m}`; console.log(l); appendFileSync(`${out}/s3b_log.txt`, l + '\n'); };
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: false, outDir: out });
const p = s.page;
const api = [];
p.on('response', (r) => { if (r.url().includes('/api/')) api.push(`${new Date().toISOString()} ${r.request().method()} ${new URL(r.url()).pathname} ${r.status()}`); });
const shot = (n) => p.screenshot({ path: `${out}/s3b_${n}.png` });
try {
  await p.goto(APP, { waitUntil: 'networkidle', timeout: 60000 }); await p.waitForTimeout(3000);
  await p.getByRole('button', { name: 'Get Started' }).first().click(); await p.waitForTimeout(3000);
  await p.getByRole('button', { name: /04\s*Review/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(6000);
  const rv = await p.locator('body').innerText();
  log('review run=' + (rv.includes('Happy path bakehouse 2') ? 'bakehouse-2 shown' : 'NOT bakehouse 2') + ' atStake=' + (rv.match(/AT STAKE\s*\n\s*([^\n]+)/)?.[1] || 'n/a'));
  await shot('01_review');
  await p.getByRole('button', { name: 'Start use case MVP' }).filter({ visible: true }).first().click(); await p.waitForTimeout(6000);
  await p.getByRole('button', { name: 'Start Use Case MVP with Genie' }).filter({ visible: true }).first().click(); await p.waitForTimeout(6000);
  await shot('02_wizard');
  await p.getByRole('button', { name: /Review & build/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(4000);
  await shot('03_review_build');
  const body = await p.locator('body').innerText();
  log('step9 body: ' + body.slice(body.indexOf('Review & build') > 0 ? body.indexOf('Review & build') : 0, (body.indexOf('Review & build') > 0 ? body.indexOf('Review & build') : 0) + 1200).replace(/\n+/g, ' | '));
  const btns = await p.getByRole('button').evaluateAll(els => els.map(e => ({ t: e.innerText.trim().replace(/\n/g, ' / ').slice(0, 70), dis: e.disabled })).filter(x => x.t));
  log('buttons: ' + JSON.stringify(btns.filter(b => /build|start|submit|create|mvp|genie|app/i.test(b.t)).slice(0, 30)));
} catch (e) { log('FAILED ' + String(e.message).split('\n')[0]); await shot('FAIL'); }
log('api: ' + api.slice(-25).join(' ;; '));
log('pageErrors=' + JSON.stringify(s.pageErrors) + ' blocked=' + JSON.stringify(s.blocked));
await s.close();
