#!/usr/bin/env node
// rc.1 customer-journey walk for App inspire-cust-rehearsal (W2). One headless browser, for our own testing only.
//
//   node rc1_w2_walk.mjs --app <InspireAppUrl> [--profile my-uae] [--out ~/claude/inspire/kwalk/runs/rc1_w2]
//
// Writes results.json and shots/*.png under --out. Each check records RAG: PASS (🟢), FAIL (🔴), MANUAL (🟡, could not be
// decided by script, needs eyes on the screenshot). Not run yet: written ahead of the rc.1 "installed" message.
import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { openSession, newResults, saveResults, findClickTarget } from './lib.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]);
  return acc;
}, []));

const appUrl = args.app;
if (!appUrl) throw new Error('--app <InspireAppUrl> is required');
const profile = args.profile || 'my-uae';
const outDir = (args.out || `${homedir()}/claude/inspire/kwalk/runs/rc1_w2`).replace(/^~/, homedir());
mkdirSync(`${outDir}/shots`, { recursive: true });

const RAG = { PASS: '🟢', FAIL: '🔴', MANUAL: '🟡' };
const results = newResults({ appUrl, profile, build: 'v1.5.3-rc.1', walker: 'W2' });
const session = await openSession({ appUrl, profile, readonly: false, outDir, viewport: { width: 1440, height: 900 } });
const { page } = session;

const seen = [];
function record(req, check, status, evidence) {
  const row = { req, check, rag: RAG[status], status, evidence };
  results.rows.push(row);
  seen.push(row);
  console.log(`${row.rag} ${req} ${check}: ${evidence}`);
  saveResults(outDir, results);
}
async function shot(name) {
  await page.screenshot({ path: `${outDir}/shots/${name}.png`, fullPage: false }).catch(() => {});
}
async function bodyText() {
  return page.locator('body').innerText().catch(() => '');
}
async function settle(ms = 3000) {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(ms);
}

// 1. Home page: no "Session table not found" scare.
await page.goto(appUrl, { waitUntil: 'domcontentloaded' });
await settle(4000);
{
  const t = await bodyText();
  const scare = /Session table not found/i.test(t);
  await shot('01_home');
  record('home', 'no Session table not found scare', scare ? 'FAIL' : 'PASS', scare ? 'scare text present' : 'absent');
}

// 2. Launch picker: pick one table only.
await findClickTarget(page, 'Launch').click().catch(() => {});
await settle();
await shot('02_launch');
{
  const t = await bodyText();
  const chips = (t.match(/\b(schema|catalog)\b/gi) || []).length;
  record('launch', 'table picker shows one table only', 'MANUAL', `screenshot 02_launch; body mentions schema/catalog ${chips} times, check no schema/catalog chips`);
}

// 3. Data Filters: Row Groups on product = Tokyo Tidbits, label box ticked.
await page.getByText('Data Filters', { exact: true }).filter({ visible: true }).first().click().catch(() => {});
await settle();
await page.getByText('Row Groups', { exact: true }).filter({ visible: true }).first().click().catch(() => {});
await settle(2000);
await page.getByText('Tokyo Tidbits', { exact: true }).filter({ visible: true }).first().click().catch(() => {});
await settle(1000);
await shot('03_filters');
{
  const box = page.getByRole('textbox').filter({ hasText: /Tokyo Tidbits/ }).first();
  const label = await box.inputValue().catch(() => '');
  record('filters', 'label box reads Tokyo Tidbits', label.includes('Tokyo Tidbits') ? 'PASS' : 'FAIL', `label value: "${label}"`);
}
{
  await page.getByText('PDF', { exact: false }).first().isChecked?.().catch(() => {});
  await shot('03b_outputs');
  record('outputs', 'PDF and Excel ticked by default', 'MANUAL', 'screenshot 03b_outputs, confirm both boxes ticked before Discover');
}

// 4. Start Discover, watch Monitor for grant banner (REQ-138) and Permission Required dialog.
await findClickTarget(page, 'Start discover').click().catch(() => {});
await settle(5000);
await shot('04_discover_start');
{
  const t = await bodyText();
  const grant = /GRANT READ|grant access|Permission Required/i.test(t);
  record('REQ-138', 'no grant banner on Monitor during Discover', grant ? 'FAIL' : 'PASS', grant ? 'grant or permission text seen, see 04_discover_start' : 'no grant text at start');
}
// Poll until the run ends (max 40 min), recording any permission dialog.
const started = Date.now();
let done = false;
while (!done && Date.now() - started < 40 * 60 * 1000) {
  await page.waitForTimeout(20000);
  const t = await bodyText();
  if (/Permission Required/i.test(t)) {
    await shot(`04_permission_${Date.now()}`);
    record('perm', 'Permission Required dialog during Discover', 'FAIL', 'dialog appeared, see screenshot');
  }
  done = /SUCCESS|Discover complete|Use cases are ready|Done/i.test(t) && !/Running|In progress/i.test(t);
}
await shot('05_discover_end');
record('discover', 'Discover finished', done ? 'PASS' : 'FAIL', done ? 'end state seen' : 'no end state within 40 min');

// 5. Names carry Tokyo Tidbits; count labels true (REQ-146).
await settle(3000);
{
  const t = await bodyText();
  const names = (t.match(/Tokyo Tidbits/g) || []).length;
  record('REQ-146', 'names carry Tokyo Tidbits', names > 0 ? 'PASS' : 'FAIL', `"Tokyo Tidbits" appears ${names} times; compare with use case count in screenshot`);
  record('REQ-146', 'count labels match the list', 'MANUAL', 'read the Home "high quality" count against the number of cards in 05_discover_end');
}

// 6. Rename one use case; stored name must not join old text (REQ-144).
await findClickTarget(page, 'Rename', { prefix: true }).click().catch(() => {});
await settle(1000);
await page.keyboard.press('Meta+A');
await page.keyboard.type('Protect Tokyo Tidbits Card Payments from Fraud Losses');
await page.keyboard.press('Enter');
await settle(3000);
await page.reload({ waitUntil: 'domcontentloaded' });
await settle(4000);
await shot('06_renamed');
{
  const t = await bodyText();
  const joined = /Fraud Losses\s*Protect Tokyo Tidbits/i.test(t);
  record('REQ-144', 'renamed name has no old text joined', joined ? 'FAIL' : 'PASS', joined ? 'old text joined onto new name' : 'no joined old text');
}

// 7. Build page drawer closed on load and not covering the page (REQ-143); card buttons not overlapping (REQ-145).
await findClickTarget(page, 'Build', { prefix: false }).click().catch(() => {});
await settle(4000);
await shot('07_build_page');
{
  const drawer = await page.locator('[role="dialog"], [data-drawer], aside').filter({ visible: true }).count();
  record('REQ-143', 'Build drawer closed on load', drawer === 0 ? 'PASS' : 'FAIL', `visible drawer/dialog elements: ${drawer}`);
  record('REQ-145', 'card buttons do not overlap', 'MANUAL', 'inspect 07_build_page at 1440x900');
}

// 8. Build wizard: folding sections, 9 steps, Money at stake pre-filled with currency picker (REQ-141/142).
await findClickTarget(page, 'Build MVP', { prefix: true }).click().catch(() => {});
await settle(4000);
await shot('08_wizard');
{
  const t = await bodyText();
  const money = /Money at stake/i.test(t);
  const currency = await page.getByRole('combobox').filter({ hasText: /USD|AED|GBP|EUR|SAR/ }).count();
  record('REQ-142', 'Money at stake row present', money ? 'PASS' : 'FAIL', money ? 'label seen' : 'label missing');
  record('REQ-142', 'currency picker present', currency > 0 ? 'PASS' : 'FAIL', `currency controls: ${currency}`);
  record('REQ-141', 'wizard shows 9 folding steps', 'MANUAL', 'count the step headers in 08_wizard and expand one');
}

await session.close();
saveResults(outDir, results);
const tally = seen.reduce((acc, r) => { acc[r.status] = (acc[r.status] || 0) + 1; return acc; }, {});
console.log('TALLY', JSON.stringify(tally));
