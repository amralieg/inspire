// Build MVP part of the journey (REQ-E2E-01): open Review, click Build MVP on one use case, step the wizard, start it, then watch the row until it reads Open MVP (or Building).
// Usage: --session <id> --vp desktop|laptop [--uc <title>] [--wait-min N] [--outputs dashboard,alert: tick those wizard output cards] [--no-start: only read B04 of an already built --uc, never start a build] [--storage-only: step the wizard to its last step, record B02s (REQ-528b), close it, never press Build it Now]. Own file; journey.mjs untouched.
import { mvpPageData, mvpAssetsGreen, mvpStorageStep, mvpListRow, alertRecipient, wizardLoading, walkExitCode } from './mvpChecks.mjs';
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
  res.rows.push(r); // REQ-484 (--read-app): open the built App from the MVP page and read the value per case resolved and the per-user value-saved counter.
if (a['read-app']) await row('B07_app_value_counter', 'The built App shows value per case resolved and a per-user value-saved counter', async () => {
  if (!mvpPage) return { rag: 'FAIL', cause: 'no build page' };
  const btn = page.getByRole('button', { name: /Open App/ }).first();
  const link = page.getByRole('link', { name: /Open App/ }).first();
  const pop = ctx.context ? ctx.context.waitForEvent('page', { timeout: 20000 }).catch(() => null) : Promise.resolve(null);
  await ((await link.count()) ? link : btn).click();
  const app = (await pop) || page;
  await app.waitForLoadState('domcontentloaded').catch(() => {}); await app.waitForTimeout(15000);
  const text = (await app.locator('body').innerText().catch(() => '')).replace(/\n+/g, ' / ');
  meta.appText = text.slice(0, 1500); meta.appHost = (app.url() || '').replace(/^https?:\/\/[^/]+/, '<host>');
  if (app !== page) await app.screenshot({ path: `${out}/shots/B07_app_${viewport}.png` }).catch(() => {});
  const perCase = /(value|cost|saving)s?\W{0,12}(per|each|of each)\W{0,6}case|per case|case resolved/i.test(text);
  const counter = /saved by you|value saved|you(?:'|’)ve saved|your (?:value|saving)/i.test(text);
  meta.perCase = perCase; meta.counter = counter;
  return perCase && counter ? { rag: 'PASS' } : { rag: 'FAIL', cause: `perCase=${perCase} counter=${counter}` };
});
res.meta = meta; res.save();
  note(`${r.rag} ${id} ${viewport} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
const titleRe = (title) => new RegExp(`^Select\\s+${title.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}\\s*$`, 'i');
const rowOf = (title) => page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: titleRe(title) }) }).filter({ has: page.getByRole('button', { name: /Build MVP|Open MVP|Building|Rebuild MVP/ }) }).last();
let uc = a.uc || '';
await row('B01_list_build_mvp', 'Review list shows a Build MVP button', async () => {
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 60000 });
  const btn = page.getByRole('button', { name: /^Build MVP/ });
  meta.buildButtons = await btn.count();
  // REQ-E2E-01: a named use case that is already built (--no-start) offers Open MVP or Building, which is the state B04 reads.
  const labels = a.uc ? await rowOf(a.uc).getByRole('button').allInnerTexts().catch(() => []) : await page.getByRole('button', { name: /MVP|Building/ }).allInnerTexts();
  meta.ucs = await page.getByRole('checkbox', { name: /^Select / }).evaluateAll((l) => l.map((c) => c.getAttribute('aria-label').replace(/^Select /, '')));
  meta.listLabels = labels;
  const v = mvpListRow({ labels: meta.buildButtons && !a.uc ? ['Build MVP'] : labels, named: !!a.uc, noStart: !!a['no-start'] });
  if (v.rag !== 'PASS') throw new Error(v.cause);
  meta.alreadyBuilt = !!v.alreadyBuilt;
  if (!uc) uc = await btn.first().evaluate((b) => { let e = b; while (e && !e.querySelector('input[type=checkbox][aria-label^="Select "]')) e = e.parentElement; return e.querySelector('input[type=checkbox][aria-label^="Select "]').getAttribute('aria-label').replace(/^Select /, ''); });
  meta.uc = uc;
  meta.checkboxNames = await page.getByRole('checkbox', { name: /^Select / }).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
});
const storageOnly = !!a['storage-only'];
const noStart = !!a['no-start'] || storageOnly;
const stepsSeen = [];
if (!a['no-start']) await row('B02_wizard', `Build MVP wizard opens and steps through (${uc})`, async () => {
  await rowOf(uc).getByRole('button', { name: START_BUTTON }).first().click();
  await dlg.waitFor({ state: 'visible', timeout: 30000 });
  const start = dlg.getByRole('button', { name: FINAL_BUTTON });
  // wb77r7: the wizard first shows "Loading the steps…" (and, after a slow load, "Try again"); wait for its Next button before stepping, press Try again once.
  const nextBtn = dlg.getByRole('button', { name: /^Next/ });
  for (let w = 0; w < 2 && !(await nextBtn.count()); w++) {
    await nextBtn.first().waitFor({ state: 'visible', timeout: 90000 }).catch(() => {});
    const retry = dlg.getByRole('button', { name: /^Try again/ });
    if (!(await nextBtn.count()) && await retry.count()) { meta.wizardRetried = true; await retry.first().click().catch(() => {}); }
  }
  for (let k = 0; k < 14 && !(await start.count()); k++) {
    // A saved spec whose App target is gone (another install's App is no longer offered, D-C90-03) blocks Next until the person picks Create a new App.
    const gone = dlg.getByText(/is not one go\/inspire built that you can open/);
    // wb77r11: a default App target can be another session's App whose pages are gone (run 117052019599935 ended 'pages of the App ... could not be read'); always build a new App.
    const newApp = dlg.getByRole('radio', { name: /Create a new App/ }).first();
    if (await newApp.count() && !(await newApp.isChecked().catch(() => true))) { await newApp.check().catch(() => newApp.click()); meta.createdNewApp = true; await page.waitForTimeout(1500); }
    if (await gone.count()) { await dlg.getByRole('radio', { name: /Create a new App/ }).first().check().catch(() => dlg.getByText('Create a new App').first().click()); meta.createdNewApp = true; await page.waitForTimeout(1500); }
    // REQ-1457 (--alert-email): tick the Alert output and give it a recipient whenever those controls are on the step.
    if (a['alert-email']) {
      const box = dlg.getByRole('checkbox', { name: /^Alert\b/ }).first();
      if (await box.count() && !(await box.isChecked().catch(() => true))) { await box.check().catch(() => box.click()); meta.alertTicked = true; await page.waitForTimeout(1000); }
      const mail = dlg.getByLabel(/Email recipients/).first();
      if (await mail.count() && !(await mail.inputValue().catch(() => 'x'))) { await mail.fill(alertRecipient(a['alert-email'])); await mail.press('Enter').catch(() => {}); meta.alertEmail = true; }
    }
    stepsSeen.push({ radios: await dlg.locator('[role=radio], [role=checkbox], input[type=radio], input[type=checkbox]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || e.closest('label')?.innerText || e.parentElement?.innerText || '').map((t) => t.replace(/\s+/g, ' ').trim())), text: (await dlg.innerText()).replace(/\n+/g, ' / ') });
    // REQ-E2E-01 (--outputs dashboard,alert): tick those output cards so B06 has a Dashboard and an Alert to check.
    for (const id of String(a.outputs || '').split(',').filter(Boolean)) {
      const card = dlg.locator(`[data-output-card="${id}"]`).first();
      if (await card.count() && (await card.getAttribute('aria-checked')) !== 'true') { await card.click(); (meta.outputsTicked = meta.outputsTicked || []).push(id); await page.waitForTimeout(1500); }
    }
    // REQ-091 (--no-app): untick the App output card so this build has no App asset.
    if (a['no-app']) {
      const card = dlg.locator('[data-output-card="app"]').first();
      if (await card.count() && (await card.getAttribute('aria-checked')) === 'true') { await card.click(); meta.appUnticked = true; await page.waitForTimeout(1500); }
    }
    // REQ-329 (--grouping): on the Data groups step pick a Grouping other than the recommended one (a single column, never the whole data) and record it.
    if (a.grouping) {
      const g = dlg.locator('[data-grouping-choice]');
      if (await g.count() && !meta.groupingPicked) {
        const ids = await g.evaluateAll((rows) => rows.map((r) => ({ id: r.dataset.groupingChoice, rec: r.hasAttribute('data-recommended') || !!r.querySelector('[data-recommended]') })));
        const other = ids.find((x) => x.id !== 'all' && !x.rec && !x.id.includes(',')) || ids.find((x) => x.id !== 'all' && !x.rec);
        meta.groupingChoices = ids.map((x) => x.id + (x.rec ? '*' : '')).join('|');
        if (other) { await dlg.locator(`[data-grouping-choice="${other.id}"] input`).first().check(); meta.groupingPicked = other.id; await page.waitForTimeout(1000); }
      }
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
    for (let w = 0; w < 40 && wizardLoading(await dlg.innerText().catch(() => '')); w++) await page.waitForTimeout(3000);
    const n = dlg.getByRole('button', { name: /^Next/ });
    for (let w = 0; w < 60 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
    if (!(await n.count())) break;
    // wkx3r8: stall trace (diagnostic only, no assertion): per Next click the step label, the Next state and any alert text, so a wizard that stays on one step shows why.
    const before = (await dlg.innerText().catch(() => '')).replace(/\n+/g, ' / ');
    await n.first().click(); await page.waitForTimeout(2500);
    const after = (await dlg.innerText().catch(() => '')).replace(/\n+/g, ' / ');
    (meta.wizardTrace = meta.wizardTrace || []).push({ k, moved: before !== after, nextDisabled: await n.first().isDisabled().catch(() => null), alerts: (await dlg.locator('[role=alert]').allInnerTexts().catch(() => [])).join(' | ').slice(0, 200), text: after.slice(-220) });
  }
  // a same-named App from another walk already exists in the workspace: take the wizard's own suggested free name (its "Use <name>-2" link), the same click a person makes.
  const freeName = dlg.getByRole('button', { name: /^Use .+-\d+$/ }).or(dlg.getByText(/^Use .+-\d+$/)).first();
  // The wizard probes five names and then offers a plain next number, so with many same-named Apps from other walks one click is not enough: click again while the name is still refused (at most 12 times).
  for (let c = 0; c < 12 && (await freeName.count()); c++) {
    await freeName.click().catch(() => {}); meta.usedFreeAppName = (meta.usedFreeAppName || 0) + 1;
    await page.waitForTimeout(6000);
  }
  // the final step renders after the access check finishes (REQ-460 walk): wait for its button instead of counting it once.
  await start.first().waitFor({ state: 'visible', timeout: 45000 }).catch(() => {});

  // REQ-1421: the last step runs the Build MVP preflight ("Checking access..."); wait for it to finish before judging the step, and record what it answered.
  await start.waitFor({ state: 'visible', timeout: 90000 }).catch(() => {});
  meta.preflightOutcome = (await dlg.innerText().catch(() => '')).replace(/\n+/g, ' / ').slice(-300);
  if (!(await start.count())) { meta.wizardText = (await dlg.innerText().catch(() => 'no dialog')).replace(/\n+/g, ' / ').slice(0, 1200); meta.stepsSeen = stepsSeen.map((s) => s.text.slice(0, 300)); throw new Error('never reached the final Build it Now button'); }
  stepsSeen.push({ radios: [], text: (await dlg.innerText()).replace(/\n+/g, ' / ') });
  // REQ-091/REQ-514: the App card is locked on (always built), so --no-app can never untick it; say so instead of building a second build WITH an App.
  if (a['no-app'] && !meta.appUnticked) throw new Error('--no-app: the wizard offers no App checkbox (REQ-514: an MVP always builds its App); this build will have an App');
  meta.wizardText = (await dlg.innerText()).replace(/\n+/g, ' / ').slice(0, 400);
});
if (storageOnly) await row('B02s_storage_step', 'Storage step: no storage choice, and the wizard says which storage Inspire decided (REQ-528b)', async () => {
  const v = mvpStorageStep({ steps: stepsSeen }); meta.storage = { steps: stepsSeen.length, radios: stepsSeen.flatMap((s) => s.radios), decided: v.decided, stepTexts: stepsSeen.map((s) => s.text.slice(0, 6000)) };
  return v;
});
if (storageOnly) { await page.keyboard.press('Escape').catch(() => {}); res.meta = meta; res.save(); await browser.close(); process.exit(walkExitCode(res.rows)); }
if (!noStart) await row('B03_start', 'Start Use Case MVP with Genie', async () => {
  await dlg.getByRole('button', { name: FINAL_BUTTON }).first().click();
  await page.waitForTimeout(5000);
  meta.afterStart = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 300);
});
// REQ-595 (c104w100r2c1r2): --stop-after starts the build above, then stops it from the build page so the run holds one stopped build; the walk ends here.
if (a['stop-after']) {
  await row('B03s_stop_build', 'Stop the started build from its build page', async () => {
    await page.keyboard.press('Escape').catch(() => {});
    await page.goto(`${APP}/#/build/${session}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
    const stop = page.getByRole('button', { name: /Stop the build/ }).first();
    for (let k = 0; k < 24 && !(await stop.count()); k++) { await page.waitForTimeout(10000); await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 3000); }
    meta.buildPageText = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 600);
    if (!(await stop.count())) throw new Error('no "Stop the build" button appeared on the build page');
    await stop.click(); await page.waitForTimeout(3000);
    const ok = page.getByRole('dialog').getByRole('button', { name: /Stop/ }).last();
    if (await ok.count()) await ok.click();
    await page.waitForTimeout(15000);
    meta.afterStop = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 600);
  });
  res.meta = meta; res.save(); await browser.close(); process.exit(walkExitCode(res.rows));
}
await row('B04_open_mvp', 'MVP builds and the row offers Open MVP', async () => {
  // c122w1: run 1082655483944106 passed --wait-min 1 and B04 gave up on a build that was QUEUED/RUNNING; a build needs minutes, so a short wait is a usage error, not a product result.
  if (!noStart && a['wait-min'] !== undefined && Number(a['wait-min']) < 10) throw new Error(`--wait-min ${a['wait-min']} is too short for a started build (use 10 or more, default 25)`);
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
  if (!/Open MVP/.test(label)) {
    // REQ-460: a failed build only says "Rebuild MVP" here; record the Build page's per-step errors so the cause is readable without another run.
    // f460r10: the stepper "Build" is not a link, so f460r9 read the Review page again; go to the build route itself.
    const ucId = ((await page.locator('body').innerText().catch(() => '')).match(/\b[A-Z]{2}\d{3}UC\d{3}\b/) || [''])[0];
    for (const route of [`#/build/${session}${ucId ? `/${ucId}` : ''}`, `#/build/${session}`]) {
      await page.goto(`${APP}/${route}`, { waitUntil: 'domcontentloaded' }); await settle(page, 6000);
      meta.failedBuildUrl = page.url().replace(APP, '');
      meta.failedBuildText = (await page.locator('body').innerText().catch(() => '')).replace(/\n+/g, ' / ').slice(0, 3000);
      meta.failedBuildAlerts = await page.locator('[role=alert]').allInnerTexts().catch(() => []);
      if (/\/build\//.test(meta.failedBuildUrl) && /error|failed|ended/i.test(meta.failedBuildText)) break;
    }
    return { rag: 'FAIL', cause: `MVP cell ended as "${label}"` };
  }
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
  meta.openAppHref = await page.getByRole('link', { name: /Open App/ }).first().getAttribute('href').catch(() => null) || await page.locator('a:has-text("Open App")').first().getAttribute('href').catch(() => null);
  meta.mvpPageText = body.slice(0, 600); meta.mvpSummary = summary.replace(/\n+/g, ' / ');
  return { body, summary, alerts };
};
let mvpPage;
await row('B05_mvp_page_data', 'The Open MVP page renders the built use case data, not an empty shell', async () => {
  mvpPage = await readMvpPage();
  if (!mvpPage) return { rag: 'FAIL', cause: `Open MVP did not reach a build page: ${meta.openUrl}` };
  return mvpPageData({ ...mvpPage, uc });
});
await row('B06_mvp_assets_green', 'The built MVP assets are green: App Running, Dashboard Published, Genie Agent Live, Alert not in error, none in an error state', async () => {
  if (!mvpPage) return { rag: 'FAIL', cause: `Open MVP did not reach a build page: ${meta.openUrl}` };
  return mvpAssetsGreen(mvpPage);
});
res.meta = meta; res.save();
await browser.close();
console.log(`MVP_UC=${uc}`);
process.exit(walkExitCode(res.rows));
