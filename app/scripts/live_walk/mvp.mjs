// Build MVP part of the journey (REQ-E2E-01): open Review, click Build MVP on one use case, step the wizard, start it, then watch the row until it reads Open MVP (or Building).
// Usage: --session <id> --vp desktop|laptop [--uc <title>] [--wait-min N] [--no-start: only read B04 of an already built --uc, never start a build]. Own file; journey.mjs untouched.
import { mvpPageData, mvpAssetsGreen } from './mvpChecks.mjs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'journey-mvp', session });
const meta = { session };
const browser = await launch();
const ctx = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const { page, log, viewport, theme } = ctx;
// wkx3r4: scope to the topmost visible dialog (a Permission Required dialog can stack on the wizard); locator only, no assertion changed.
const dlg = page.locator('[role=dialog]:visible').last();
// The wizard's last step shows BUILD_IT_LABEL; "Start Use Case MVP with Genie" is only the dialog title and aria-label, never a button in it.
const FINAL_BUTTON = /All Good, Build it Now/;
// A failed or earlier build leaves the row button as "Rebuild MVP"; a fresh row says "Build MVP". The walk starts either one.
const START_BUTTON = /^(Re)?build MVP/i;
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
async function row(id, title, fn) {
  const m = mark(log); const r = { id, title, viewport, theme }; const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 1500);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  r.seconds = Math.round((Date.now() - t0) / 1000);
  res.rows.push(r); res.meta = meta; res.save();
  note(`${r.rag} ${id} ${viewport} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
const rowOf = (title) => page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${title}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Build MVP|Open MVP|Building|Rebuild MVP/ }) }).last();
let uc = a.uc || '';
await row('B01_list_build_mvp', 'Review list shows a Build MVP button', async () => {
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
  const btn = page.getByRole('button', { name: /^Build MVP/ });
  meta.buildButtons = await btn.count();
  if (!meta.buildButtons) throw new Error('no Build MVP button on the list');
  if (!uc) uc = await btn.first().evaluate((b) => { let e = b; while (e && !e.querySelector('input[type=checkbox][aria-label^="Select "]')) e = e.parentElement; return e.querySelector('input[type=checkbox][aria-label^="Select "]').getAttribute('aria-label').replace(/^Select /, ''); });
  meta.uc = uc;
});
const noStart = !!a['no-start'];
if (!noStart) await row('B02_wizard', `Build MVP wizard opens and steps through (${uc})`, async () => {
  await rowOf(uc).getByRole('button', { name: START_BUTTON }).first().click();
  await dlg.waitFor({ state: 'visible', timeout: 30000 });
  const start = dlg.getByRole('button', { name: FINAL_BUTTON });
  for (let k = 0; k < 14 && !(await start.count()); k++) {
    // A saved spec whose App target is gone (another install's App is no longer offered, D-C90-03) blocks Next until the person picks Create a new App.
    const gone = dlg.getByText(/is not one go\/inspire built that you can open/);
    if (await gone.count()) { await dlg.getByRole('radio', { name: /Create a new App/ }).first().check().catch(() => dlg.getByText('Create a new App').first().click()); meta.createdNewApp = true; await page.waitForTimeout(1500); }
    // REQ-1457 (--alert-email): tick the Alert output and give it a recipient whenever those controls are on the step.
    if (a['alert-email']) {
      const box = dlg.getByRole('checkbox', { name: /^Alert\b/ }).first();
      if (await box.count() && !(await box.isChecked().catch(() => true))) { await box.check().catch(() => box.click()); meta.alertTicked = true; await page.waitForTimeout(1000); }
      const mail = dlg.getByLabel(/Email recipients/).first();
      if (await mail.count() && !(await mail.inputValue().catch(() => 'x'))) { await mail.fill(String(a['alert-email'])); await mail.press('Enter').catch(() => {}); meta.alertEmail = true; }
    }
    // wkx3r4 (--pick-schema cat.schema): on the Results step choose "Pick a catalog and schema" and use a schema the persona can already write, so no create-schema call is made.
    if (a['pick-schema'] && !meta.pickedSchema) {
      const pick = dlg.getByRole('radio', { name: /Pick a catalog and schema/ }).first();
      if (await pick.count()) {
        const [cat, sch] = String(a['pick-schema']).split('.');
        await pick.check().catch(() => pick.click()); await page.waitForTimeout(1500);
        const catSel = dlg.getByRole('group', { name: 'Result table catalog and schema' }).locator('select, input[type=text]').first();
        if ((await catSel.evaluate((e) => e.tagName)) === 'SELECT') await catSel.selectOption(cat); else await catSel.fill(cat);
        await page.waitForTimeout(2500);
        const schSel = dlg.getByRole('group', { name: 'Result table catalog and schema' }).locator('select, input[type=text]').nth(1);
        if ((await schSel.evaluate((e) => e.tagName)) === 'SELECT') await schSel.selectOption(sch); else await schSel.fill(sch);
        meta.pickedSchema = `${cat}.${sch}`; await page.waitForTimeout(1500);
      }
    }
    const n = dlg.getByRole('button', { name: /^Next/ });
    for (let w = 0; w < 60 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
    if (!(await n.count())) break;
    // wkx3r8: stall trace (diagnostic only, no assertion): per Next click the step label, the Next state and any alert text, so a wizard that stays on one step shows why.
    const before = (await dlg.innerText().catch(() => '')).replace(/\n+/g, ' / ');
    await n.first().click(); await page.waitForTimeout(2500);
    const after = (await dlg.innerText().catch(() => '')).replace(/\n+/g, ' / ');
    (meta.wizardTrace = meta.wizardTrace || []).push({ k, moved: before !== after, nextDisabled: await n.first().isDisabled().catch(() => null), alerts: (await dlg.locator('[role=alert]').allInnerTexts().catch(() => [])).join(' | ').slice(0, 200), text: after.slice(-220) });
  }
  if (!(await start.count())) throw new Error('never reached the final Build it Now button');
  meta.wizardText = (await dlg.innerText()).replace(/\n+/g, ' / ').slice(0, 400);
});
if (!noStart) await row('B03_start', 'Start Use Case MVP with Genie', async () => {
  await dlg.getByRole('button', { name: FINAL_BUTTON }).first().click();
  await page.waitForTimeout(5000);
  meta.afterStart = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 300);
});
await row('B04_open_mvp', 'MVP builds and the row offers Open MVP', async () => {
  await page.keyboard.press('Escape').catch(() => {});
  const t0 = Date.now(); const limit = (Number(a['wait-min']) || 25) * 60000; let label = '';
  while (Date.now() - t0 < limit) {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
    // "Rebuild MVP" is also what a failed build shows, so only Open MVP ends the wait.
    label = (await rowOf(uc).getByRole('button', { name: /Open MVP/ }).count()) ? 'Open MVP' : await rowOf(uc).getByRole('button', { name: /Build MVP|Building|Rebuild MVP/ }).first().innerText().catch(() => '?');
    note(`mvp cell: ${label}`);
    if (/Open MVP/.test(label)) break;
    await page.waitForTimeout(60000);
  }
  meta.mvpCell = label;
  if (!/Open MVP/.test(label)) return { rag: 'FAIL', cause: `MVP cell ended as "${label}"` };
  await rowOf(uc).getByRole('button', { name: /Open MVP/ }).first().click(); await settle(page, 4000);
  meta.openUrl = page.url().replace(APP, '');
});
const readMvpPage = async () => {
  if (!/\/build\//.test(meta.openUrl || '')) return null;
  await page.waitForFunction(() => !document.querySelector('[role=status], .animate-spin'), null, { timeout: 90000 }).catch(() => {});
  await settle(page, 4000);
  const body = (await page.locator('body').innerText()).replace(/\n+/g, ' / ');
  const summary = await page.getByRole('region', { name: 'Build summary' }).first().innerText({ timeout: 5000 }).catch(() => '');
  const alerts = await page.locator('[role=alert]').allInnerTexts();
  meta.mvpPageText = body.slice(0, 600); meta.mvpSummary = summary.replace(/\n+/g, ' / ');
  return { body, summary, alerts };
};
let mvpPage;
await row('B05_mvp_page_data', 'The Open MVP page renders the built use case data, not an empty shell', async () => {
  mvpPage = await readMvpPage();
  if (!mvpPage) return { rag: 'FAIL', cause: `Open MVP did not reach a build page: ${meta.openUrl}` };
  return mvpPageData(mvpPage);
});
await row('B06_mvp_assets_green', 'The built MVP assets are green: App Running, Dashboard Published, Genie Agent Live, Alert not in error, none in an error state', async () => {
  if (!mvpPage) return { rag: 'FAIL', cause: `Open MVP did not reach a build page: ${meta.openUrl}` };
  return mvpAssetsGreen(mvpPage);
});
res.meta = meta; res.save();
await browser.close();
console.log(`MVP_UC=${uc}`);
