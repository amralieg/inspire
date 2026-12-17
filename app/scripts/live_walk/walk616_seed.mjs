// REQ-616 R02: save one business profile through the UI. Stand-alone launch page (#/launch): Business Name, tick one table, Get Started,
// "Save these settings as a business profile?" > Save and run. Usage: --tables cat.schema.table [--profile-name NAME]. Starts one Discover run (the save and the run are one button).
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { tickTables } from './walkpick.mjs';
const a = args(); const out = a.out; const VP = a.viewport || 'desktop';
const TABLES = String(a.tables || '').split(',').filter(Boolean); const [CAT, SCH] = (TABLES[0] || '..').split('.');
const NAME = a['profile-name'] || 'Walk profile';
const res = results(out, { walk: 'walk616_seed', viewport: VP });
const browser = await launch(); const { page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
const saves = []; page.on('response', (r) => { const u = new URL(r.url()); if (/\/api\/inspire\/profiles/.test(u.pathname) && r.request().method() === 'POST') saves.push(`${r.status()} POST ${u.pathname}`); });
let m = mark(log);
async function row(id, desc, ok, evidence) {
  const d = since(log, m); m = mark(log); const bad = d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length;
  await page.screenshot({ path: `${out}/shots/${VP}_${id}.png` }).catch(() => {});
  res.rows.push({ id: `${VP}_${id}`, verdict: ok && !bad ? 'PASS' : 'FAIL', desc, evidence, ...d }); res.save(); console.log(id, ok && !bad ? 'PASS' : 'FAIL', desc, evidence);
  return ok && !bad;
}
try {
  await page.goto(`${APP}/#/launch`, { waitUntil: 'domcontentloaded' }); await settle(page, 6000);
  await page.getByLabel('Business Name', { exact: true }).fill('Walk profile business');
  await row('S01_business', 'open #/launch, type Business Name', true, `url ${page.url().replace(APP, '')}`);
  // Picker rows are buttons (PickerList), not inputs: a click toggles the row.
  const pick = async (n) => { const t = page.getByText(n, { exact: true }).first(); await t.waitFor({ timeout: 120000 }); await t.click(); await settle(page, 3000); };
  await page.getByPlaceholder('Search catalogs...').fill(CAT); await settle(page, 1500);
  await pick(CAT); await pick(SCH);
  const picked = !/Nothing picked yet/.test(await page.locator('body').innerText());
  await row('S02_schema', 'pick the fixture catalog then schema (3-column picker)', picked, `Unity Catalog Metadata shows a pick: ${picked}`);
  const go = page.getByRole('button', { name: /^Start run$/ }).last();
  for (let k = 0; k < 30 && await go.isDisabled(); k++) await page.waitForTimeout(2000);
  await go.click(); await settle(page, 2500);
  const dlg = page.locator('[data-launch-save-profile]');
  await dlg.waitFor({ state: 'visible', timeout: 15000 });
  await row('S03_save_dialog', 'click Start run: save-as-profile dialog opens', true, (await dlg.innerText()).replace(/\s+/g, ' ').slice(0, 160));
  await dlg.getByRole('textbox').fill(NAME);
  await page.locator('[data-launch-save-run]').click();
  for (let k = 0; k < 40 && !/#\/monitor\/\d+/.test(page.url()); k++) await page.waitForTimeout(3000);
  const mm = /#\/monitor\/(\d+)(?:\/(\d+))?/.exec(page.url());
  await row('S04_save_and_run', 'Save and run: profile POST 200, monitor opens', !!mm && saves.some((s) => s.startsWith('200')), `saves ${saves.join(';')}; session ${mm ? mm[1] : 'none'}`);
  res.session = mm ? mm[1] : null;
  await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded' }); await settle(page, 5000);
  await page.getByRole('button', { name: /start new discovery/i }).first().click(); await settle(page, 2500);
  const cards = await page.locator('[role=radio]').allInnerTexts();
  await row('S05_profile_listed', 'wizard Start step lists the saved profile', cards.some((t) => t.includes(NAME)), `radio cards ${cards.map((t) => t.split('\n')[0]).join('|')}`);
} catch (e) { await row('SXX_error', 'seed aborted', false, String(e.message).split('\n')[0].slice(0, 300)); }
res.save(); await browser.close();
