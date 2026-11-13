import { openSession } from './lib.mjs';
import { appendFileSync } from 'node:fs';
const APP = 'https://inspire-happy-path-franchises-3642885996758754.14.azure.databricksapps.com';
const out = '<MAC_HOME>/claude/inspire/kwalk/runs/happy_path';
const log = (m) => { const l = `${new Date().toISOString()} ${m}`; console.log(l); appendFileSync(`${out}/s4_log.txt`, l + '\n'); };
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: false, outDir: out });
const p = s.page;
const shot = (n) => p.screenshot({ path: `${out}/s4_${n}.png` });
try {
  await p.goto(APP, { waitUntil: 'networkidle', timeout: 90000 }); await p.waitForTimeout(4000);
  await p.getByRole('button', { name: /Ask Genie/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(4000);
  await shot('02_ask_genie_open');
  const box = p.getByPlaceholder('Ask about the data in this use case').filter({ visible: true }).first();
  await box.fill('Which franchises are furthest below their peer group on average revenue per sale?');
  await p.keyboard.press('Enter');
  const t0 = Date.now(); let ans = '';
  while (Date.now() - t0 < 240000) {
    await p.waitForTimeout(5000);
    const b = await p.locator('body').innerText();
    if (/franchise|gap|peer/i.test(b.slice(b.indexOf('Which franchises are furthest below') + 40))) {
      const tail = b.slice(b.lastIndexOf('Which franchises are furthest below') + 40);
      if (tail.length > 120 && !/Thinking|Working|Generating/i.test(tail.slice(-200))) { ans = tail.slice(0, 900); break; }
    }
  }
  await shot('03_genie_answer');
  log('GENIE ANSWER: ' + (ans || 'NONE within 240s').replace(/\n+/g, ' | '));
  log('pageErrors=' + JSON.stringify(s.pageErrors) + ' blocked=' + JSON.stringify(s.blocked));
} catch (e) { log('FAILED ' + String(e.message).split('\n')[0]); await shot('FAIL'); }
await s.close();
