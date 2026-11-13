import { openSession } from './lib.mjs';
const APP = 'https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com/';
const out = '<MAC_HOME>/claude/inspire/kwalk/runs/happy_path';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: true, outDir: out });
const p = s.page;
await p.goto(APP, { waitUntil: 'networkidle' });
await p.waitForTimeout(5000);
await p.screenshot({ path: `${out}/s2_10_start_after_discover.png` });
const body = await p.locator('body').innerText();

await p.getByRole('button', { name: 'Get Started' }).first().click(); await p.waitForTimeout(4000); await p.getByRole('button', { name: /04\s*Review/ }).filter({ visible: true }).first().click();
await p.waitForTimeout(8000);
await p.screenshot({ path: `${out}/s2_11_review.png` });
const rb = await p.locator('body').innerText();
console.log('REVIEW-BODY', rb.slice(0, 3000).replace(/\n+/g, ' | '));
const raw = rb.match(/\bTraceback\b|\bException\b|\bNone\b|\bundefined\b|\bNaN\b|\bnull\b|\bError:|stack trace|\bnan\b/g) || [];
console.log('RAW-ERROR-HITS', JSON.stringify(raw));
console.log('PAGEERRORS', JSON.stringify(s.pageErrors), 'BLOCKED', JSON.stringify(s.blocked));
await s.close();
