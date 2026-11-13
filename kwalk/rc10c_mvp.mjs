// Read-only check of the built MVP App: title, visible text, row-count and label signals.
import { openSession } from './lib.mjs';
const APP = 'https://inspire-customer-fraud-3642885996758754.14.azure.databricksapps.com/';
const s = await openSession({ appUrl: APP, profile: 'my-uae', readonly: true, outDir: '<MAC_HOME>/claude/inspire/kwalk/runs/rc10c_rehearsal', viewport: { width: 1440, height: 900 } });
const { page } = s;
await page.goto(APP, { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForTimeout(25000);
console.log('TITLE', await page.title());
const t = await page.locator('body').innerText().catch(() => '');
console.log('TEXT_LEN', t.length);
const i = t.indexOf('filters could not load'); console.log('FILTER_MSG', t.slice(Math.max(0,i-80), i+500).replace(/\n+/g,' | '));
for (const k of ['Tokyo Tidbits', '583', '3,333', '3333', 'Ask Genie', 'longer than', 'Error', 'error', 'Unauthorized', 'permission']) {
  const n = (t.match(new RegExp(k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
  console.log('COUNT', k, n);
}
await page.getByText('Details', { exact: true }).filter({ visible: true }).first().click({ timeout: 10000 }).catch(e=>console.log('NO_DETAILS', e.message.split(String.fromCharCode(10))[0])); await page.waitForTimeout(3000); const t2 = await page.locator('body').innerText().catch(() => ''); const j = t2.search(/GRANT|grant/); console.log('DETAILS', t2.slice(Math.max(0,j-400), j+500).replace(/\n+/g,' | '));
  await page.screenshot({ path: '<MAC_HOME>/claude/inspire/kwalk/runs/rc10c_rehearsal/shots/mvp_app.png' });
console.log('BLOCKED', s.blocked.length, 'PAGEERR', JSON.stringify(s.pageErrors.slice(0, 3)), 'FAILREQ', JSON.stringify(s.failedRequests.slice(0, 3)));
await s.close();
