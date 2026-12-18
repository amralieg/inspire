// REQ-577: Start shows one coloured "Start New Discovery" button above the runs list (demo run is a row); the wizard's first step is
// "What would you like to do?" with two choices; the Discover path reaches the Data step with "Find suitable data for me" and "I'll choose it myself".
// Never presses a launch button. One screenshot per row, a PASS/FAIL per row.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const VP = a.viewport || 'desktop';
const res = results(out, { walk: 'walk577', viewport: VP });
const browser = await launch(); const { page, log, context } = await openContext(browser, { viewport: VP, theme: 'light' });
async function row(id, desc, m, ok, evidence) {
  const d = since(log, m); const bad = d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length;
  await page.screenshot({ path: `${out}/shots/${VP}_${id}.png` }).catch(() => {});
  res.rows.push({ id: `${VP}_${id}`, verdict: ok && !bad ? 'PASS' : 'FAIL', desc, evidence, ...d }); res.save();
  console.log(id, ok && !bad ? 'PASS' : 'FAIL', desc, evidence);
}
const steps = () => page.evaluate(() => [...document.querySelectorAll('[data-wiz-step]')].map((e) => e.getAttribute('data-wiz-step')));
const bodyText = () => page.evaluate(() => document.body.innerText);

let m = mark(log);
await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded' }); await settle(page, 6000);
const btn = page.getByRole('button', { name: /^\s*start new discovery\s*$/i });
const nBtn = await btn.count();
const bg = nBtn ? await btn.first().evaluate((e) => getComputedStyle(e).backgroundColor) : '';
const coloured = !!bg && !/^rgba\(0, 0, 0, 0\)$|^rgb\(255, 255, 255\)$/.test(bg);
const visible = nBtn ? await btn.first().isVisible() : false;
let txt = await bodyText();
const oldCards = /I have data|No data/i.test(txt);
await row('S01_start_button', 'Start shows one visible coloured Start New Discovery button and no I have data / No data cards', m, nBtn === 1 && visible && coloured && !oldCards, `buttons ${nBtn}; visible ${visible}; background ${bg}; old cards ${oldCards}`);

m = mark(log);
const runsHeading = /previous runs/i.test(txt); const demo = /demo/i.test(txt);
await row('S02_runs_list', 'the runs list is on Start and the demo run is a row in it', m, runsHeading && demo, `Previous runs heading ${runsHeading}; demo text ${demo}`);

m = mark(log);
await btn.first().click({ timeout: 8000 }).catch(() => {}); await settle(page, 2000);
let st = await steps(); txt = await bodyText();
await row('S03_wizard_opens', 'clicking Start New Discovery opens the wizard', m, st.length > 0, `steps ${st.join(',')}`);

// Step 1 may be the business step; fill and continue until the path step shows.
for (let i = 0; i < 4 && !(await steps()).includes('path'); i++) {
  const name = page.getByLabel(/business name/i);
  if (await name.count()) { if (!(await name.first().inputValue().catch(() => 'x'))) await name.first().fill('Walk test business').catch(() => {}); }
  const next = page.getByRole('button', { name: /^\s*(next|continue)\b/i });
  if (await next.count() && await next.first().isEnabled().catch(() => false)) { await next.first().click().catch(() => {}); await settle(page, 1500); } else break;
}
m = mark(log);
st = await steps(); txt = await bodyText();
const hasDiscover = /Discover use cases from data/i.test(txt); const hasMatch = /Match use cases to existing data/i.test(txt);
await row('S04_path_choices', 'the "What would you like to do?" step offers Discover use cases from data and Match use cases to existing data', m,
  /what would you like to do/i.test(txt) && hasDiscover && hasMatch, `steps ${st.join(',')}; discover ${hasDiscover}; match ${hasMatch}`);

m = mark(log);
await page.getByText(/Discover use cases from data/i).first().click().catch(() => {}); await settle(page, 800);
for (let i = 0; i < 6 && !(await steps()).includes('data'); i++) {
  const next = page.getByRole('button', { name: /^\s*(next|continue)\b/i });
  if (await next.count() && await next.first().isEnabled().catch(() => false)) { await next.first().click().catch(() => {}); await settle(page, 1500); } else break;
}
st = await steps(); txt = await bodyText();
const find = /(Find suitable data for me|Let go\/inspire find suitable data)/i.test(txt); const choose = /(I'll choose it myself|Let me choose)/i.test(txt);
const advice = /production catalogs only/i.test(txt);
await row('S05_data_step', 'the Data step offers the find-suitable-data and choose-yourself options (REQ-587 labels "Let go/inspire find suitable data" and "Let me choose"), and advises production catalogs only', m, find && choose && advice,
  `steps ${st.join(',')}; find ${find}; choose ${choose}; advice ${advice}`);
res.save(); await context.close(); await browser.close();
