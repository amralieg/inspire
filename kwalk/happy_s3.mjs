// Step 3 driver: build the top use case through the App's wizard with defaults (App on, Genie on). One browser process.
import { openSession } from './lib.mjs';
import { appendFileSync } from 'node:fs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com/';
const out = '<MAC_HOME>/claude/inspire/kwalk/runs/happy_path';
const log = (m) => { const l = `${new Date().toISOString()} ${m}`; console.log(l); appendFileSync(`${out}/s3_log.txt`, l + '\n'); };
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: false, outDir: out });
const p = s.page;
const api = [];
p.on('response', (r) => { if (r.url().includes('/api/')) api.push(`${new Date().toISOString()} ${r.request().method()} ${new URL(r.url()).pathname} ${r.status()}`); });
const shot = (n) => p.screenshot({ path: `${out}/s3_${n}.png` });
try {
  await p.goto(APP, { waitUntil: 'networkidle', timeout: 60000 }); await p.waitForTimeout(4000);
  await p.getByRole('button', { name: 'Get Started' }).first().click(); await p.waitForTimeout(4000);
  await p.getByRole('button', { name: /04\s*Review/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(6000);
  await p.getByRole('button', { name: 'Start use case MVP' }).filter({ visible: true }).first().click(); await p.waitForTimeout(6000);
  await shot('02_wizard_open');
  log('wizard open');
  await p.getByRole('button', { name: /9\. Review & build/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(4000);
  await shot('03_review_build');
  const body = (await p.locator('body').innerText());
  log('review-build body: ' + body.slice(0, 1800).replace(/\n+/g, ' | '));
  const btns = await p.getByRole('button').evaluateAll(els => els.map(e => (e.innerText || '').trim()).filter(Boolean));
  log('buttons: ' + JSON.stringify([...new Set(btns)].filter(t => /build|start|submit|launch|create|mvp/i.test(t))));
} catch (e) { log('FAILED ' + String(e.message).split('\n')[0]); await shot('FAIL'); }
log('api: ' + api.slice(-30).join(' ;; '));
log('pageErrors=' + JSON.stringify(s.pageErrors) + ' blocked=' + JSON.stringify(s.blocked));
await s.close();
