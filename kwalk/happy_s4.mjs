import { openSession } from './lib.mjs';
import { appendFileSync } from 'node:fs';
const APP = 'https://inspire-happy-path-franchises-3642885996758754.14.azure.databricksapps.com';
const out = '<MAC_HOME>/claude/inspire/kwalk/runs/happy_path';
const log = (m) => { const l = `${new Date().toISOString()} ${m}`; console.log(l); appendFileSync(`${out}/s4_log.txt`, l + '\n'); };
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: false, outDir: out });
const p = s.page;
const shot = (n) => p.screenshot({ path: `${out}/s4_${n}.png` });
try {
  const resp = await p.goto(APP, { waitUntil: 'networkidle', timeout: 90000 });
  log('goto status ' + (resp && resp.status()));
  await p.waitForTimeout(5000);
  await shot('01_app_home');
  const body = await p.locator('body').innerText();
  log('home body: ' + body.slice(0, 900).replace(/\n+/g, ' | '));
  const rows = await p.locator('table tbody tr, [role=row]').count();
  log('table/row elements: ' + rows);
  const ctl = await p.locator('button, a, input, textarea').evaluateAll(els => els.map(e => (e.innerText || e.placeholder || e.getAttribute('aria-label') || '').trim().slice(0, 40)).filter(Boolean));
  log('controls: ' + JSON.stringify([...new Set(ctl)].slice(0, 60)));
  log('pageErrors=' + JSON.stringify(s.pageErrors) + ' blocked=' + JSON.stringify(s.blocked));
} catch (e) { log('FAILED ' + String(e.message).split('\n')[0]); await shot('FAIL'); }
await s.close();
