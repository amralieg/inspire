// Step 3 phase B: same wizard path as phase A, wait out "Checking access", click the build submit, log the build response.
import { openSession } from './lib.mjs';
import { appendFileSync } from 'node:fs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com/';
const out = '<MAC_HOME>/claude/inspire/kwalk/runs/happy_path';
const log = (m) => { const l = `${new Date().toISOString()} ${m}`; console.log(l); appendFileSync(`${out}/s3c_log.txt`, l + '\n'); };
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: false, outDir: out });
const p = s.page;
const api = [];
p.on('response', async (r) => {
  const u = r.url(); if (!u.includes('/api/')) return;
  const line = `${new Date().toISOString()} ${r.request().method()} ${new URL(u).pathname} ${r.status()}`;
  api.push(line);
  if (r.request().method() === 'POST' && /implement\/(build|run|submit|start|launch)/.test(u)) {
    try { log('BUILD-RESPONSE ' + line + ' ' + (await r.text()).slice(0, 600)); } catch (e) { log('BUILD-RESPONSE ' + line); }
  }
});
async function clickVisible(page, name, ms = 60000) {
  const src = name instanceof RegExp ? name.source : null;
  const txt = name instanceof RegExp ? null : name;
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const ok = await page.evaluate(({ src, txt }) => {
      const re = src ? new RegExp(src) : null;
      const b = [...document.querySelectorAll('button')].find(e => { const r = e.getBoundingClientRect(); const t = e.innerText.trim(); return r.width > 0 && r.height > 0 && !e.disabled && (re ? re.test(t) : t === txt); });
      if (b) { b.click(); return true; }
      return false;
    }, { src, txt });
    if (ok) return true;
    await page.waitForTimeout(1500);
  }
  throw new Error('not visible: ' + name);
}
const shot = (n) => p.screenshot({ path: `${out}/s3c_${n}.png` });
try {
  await p.goto(APP, { waitUntil: 'networkidle', timeout: 60000 }); await p.waitForTimeout(3000);
  await clickVisible(p, 'Get Started'); await p.waitForTimeout(3000);
  await clickVisible(p, /04\s*Review/); await p.waitForTimeout(6000);
  await clickVisible(p, 'Start use case MVP'); await p.waitForTimeout(6000);
  await clickVisible(p, 'Start Use Case MVP with Genie'); await p.waitForTimeout(6000);
  for (let i = 0; i < 14; i += 1) {
    const clicked = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(e => /^Next/.test(e.innerText.trim()) && e.getBoundingClientRect().y > 500 && !e.disabled); if (b) { b.click(); return true; } return false; });
    if (!clicked) break;
    await p.waitForTimeout(2500);
  }
  log('wizard walked; on last step: ' + (await p.locator('body').innerText()).includes('What it builds'));
  await shot('00_last_step');
  // wait for the access check to finish; the submit is the bottom-right dialog button
  const t0 = Date.now(); let label = '';
  while (Date.now() - t0 < 240000) {
    const cands = await p.getByRole('button').evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return { t: e.innerText.trim().replace(/\n/g, ' ').slice(0, 80), dis: e.disabled, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width) }; }).filter(x => x.t && x.x > 800 && x.y > 680 && x.w > 80));
    if (cands.length && !cands.some(c => /Checking/i.test(c.t))) { label = JSON.stringify(cands); break; }
    if (cands.length) label = 'pending: ' + JSON.stringify(cands);
    await p.waitForTimeout(4000);
  }
  log('submit candidates: ' + label);
  await shot('01_before_submit');
  const sub = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].filter(e => { const r = e.getBoundingClientRect(); return r.x > 800 && r.y > 680 && r.width > 80 && !e.disabled && !/Back|Checking/i.test(e.innerText); }).pop(); if (b) { const t = b.innerText.trim(); b.click(); return t; } return null; });
  if (!sub) throw new Error('no enabled submit: ' + label.slice(0, 200));
  const cand = { t: sub };
  log('clicked submit: ' + cand.t);
  await p.waitForTimeout(20000);
  await shot('02_after_submit');
  log('after submit: ' + (await p.locator('body').innerText()).slice(0, 700).replace(/\n+/g, ' | '));
} catch (e) { log('FAILED ' + String(e.message).split('\n')[0]); await shot('FAIL'); }
log('api tail: ' + api.slice(-20).join(' ;; '));
log('pageErrors=' + JSON.stringify(s.pageErrors) + ' blocked=' + JSON.stringify(s.blocked));
await s.close();
