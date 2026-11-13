// Captures the JSON the App loads for the use-case list. Read-only (GET only).
import { openSession } from './lib.mjs';
const APP = 'https://inspire-cust-rehearsal-3642885996758754.14.azure.databricksapps.com';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: true, outDir: '<MAC_HOME>/claude/inspire/kwalk/runs/rc10c_rehearsal' });
const { page } = s;
const hits = [];
page.on('response', async (r) => {
  const u = r.url();
  if (!u.includes(APP.replace('https://', ''))) return;
  if (!/api/.test(u)) return;
  try { const t = await r.text(); if (/N01-U02|Fraud Losses/.test(t)) hits.push({ url: u.replace(APP, ''), body: t }); } catch {}
});
await page.goto(APP, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForTimeout(6000);
await page.getByRole('button', { name: /Get Started/ }).first().click().catch(() => {});
await page.waitForTimeout(4000);
await page.getByText('Customer Rehearsal', { exact: true }).first().click().catch(() => {});
await page.waitForTimeout(6000);
for (const h of hits.slice(0, 6)) {
  console.log('URL', h.url);
  let j = null; try { j = JSON.parse(h.body); } catch {}
  const pick = (o) => (o && typeof o === 'object') ? Object.fromEntries(Object.entries(o).filter(([k]) => /user_use_case_name|use_case$|name_with_technique|^Name$|^name$|use_case/i.test(k))) : o;
  const arr = j && (Array.isArray(j) ? j : (j.use_cases || j.usecases || j.items || j.rows || []));
  if (Array.isArray(arr)) arr.filter((x) => JSON.stringify(x).includes('N01-U02')).forEach((x) => console.log(JSON.stringify(pick(x), null, 1)));
  else console.log(h.body.slice(0, 600));
}
console.log('captured responses with N01-U02 or Fraud Losses:', hits.length);
await s.close();
