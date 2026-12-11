// C47-CUJ-C16 (REQ-104): on a built own MVP, the Build page "Build next on the same data" lists sibling use cases, each with a highlighted
// "Build Now" (builds with the live App's settings, no wizard) and "Build custom" (opens the wizard).
// Phases (--phase):
//   next   (default) READ-ONLY, matrix 1440x900/1280x800/390 x light/dark: Home > Get Started > run > Build tab > own built use case > section, buttons,
//                    Build custom opens the wizard for the sibling, Cancel. Never presses Build Now or Build it.
//   now    REAL Build Now on --sibling (desktop light only): no dialog opens, button shows Building, progress shows in the rail. Rule 7 is enforced on
//          the wire: the /implement/submit body is inspected and aborted when any email field is non-empty.
//   custom REAL Build custom on --sibling (desktop light only): wizard to the Build step, RULE 7 clear failure emails + assert empty, --submit presses Build it.
// Args: --session <id> --uc "<own built c47c_ use case>" [--sibling "<c47c_ sibling name>"] [--phase next|now|custom] [--submit] [--vp desktop,laptop,phone] [--allow_unprefixed 1]
import { writeFileSync, appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args(); const out = a.out || process.env.WALK_OUT || '.';
const phase = a.phase || 'next';
const session = a.session || '';
const UC = String(a.uc || '').trim();
const SIB = String(a.sibling || '').trim();
const res = results(out, { walk: `cujc_buildlife_next-${phase}`, phase, session, uc: UC, sibling: SIB || null });
const note = (m) => { const l = `[${new Date().toISOString().slice(11, 19)}] ${m}`; console.log(l); appendFileSync(`${out}/walk.notes`, l + '\n'); };
if (!session || !UC) throw new Error('--session and --uc are required');
if (phase !== 'next' && (!SIB || (!SIB.startsWith('c47c_') && a.allow_unprefixed !== '1'))) throw new Error('refusing: --sibling must be an own c47c_ use case for a real build');
const vps = !a.vp || a.vp === 'all' ? Object.keys(VIEWPORTS) : a.vp.split(',');
const CELLS = phase === 'next' ? vps.flatMap((v) => THEMES.map((t) => [v, t])) : [['desktop', 'light']];
const browser = await launch();

async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx; const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, opts.settle ?? 1000);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, '');
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); res.save();
  note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || r.detail || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
const visible = (loc, ms = 30000) => loc.first().waitFor({ state: 'visible', timeout: ms });
const click = async (loc) => { await loc.first().click(); await settle(loc.page(), 1500); };
const body = (page) => page.locator('body').innerText();
// REQ-145: no two visible controls overlap, none sticks out of the viewport horizontally (scoped to the Build next section when given).
const overlaps = (page, scope) => page.evaluate((sel) => {
  const vw = document.documentElement.clientWidth;
  const root = (sel && document.querySelector(sel)) || document;
  const label = (e) => (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 25);
  const els = [...root.querySelectorAll('button, a[href], input[type=checkbox], [role=tab]')].filter((e) => e.offsetParent && e.getBoundingClientRect().width > 0);
  const bad = [];
  for (let i = 0; i < els.length; i++) {
    const A = els[i].getBoundingClientRect();
    if (A.right > vw + 1 && !els[i].closest('.overflow-x-auto, .overflow-auto')) bad.push(`out:${label(els[i])}`);
    for (let j = i + 1; j < els.length; j++) {
      if (els[i].contains(els[j]) || els[j].contains(els[i])) continue;
      const B = els[j].getBoundingClientRect();
      if (Math.min(A.right, B.right) - Math.max(A.left, B.left) > 2 && Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 2) bad.push(`${label(els[i])} x ${label(els[j])}`);
    }
  }
  return bad.slice(0, 8);
}, scope || null);

// Home > Get Started > the run's Review page (product link when on screen; the hash route is the logged AMBER fallback), then the Build tab.
async function toBuild(ctx) {
  const { page } = ctx; let via = 'product link';
  await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await click(page.getByRole('button', { name: 'Get Started' }));
  const link = page.locator(`a[href*="${session}"], [data-session-id="${session}"], :text("${session}")`).first();
  if (await link.isVisible().catch(() => false)) await click(link);
  else { via = 'FALLBACK hash route (no run link found from Get Started)'; await page.goto(`${APP}/#/review/${encodeURIComponent(session)}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000); }
  await page.getByRole('button', { name: /^04\b/ }).click({ timeout: 60000 }); // step 04 = Build (cujc_buildpage C01_buildtab)
  await page.locator('[data-implement-rail]').first().waitFor({ timeout: 120000 });
  await settle(page, 2500);
  return via;
}
// The rail (ImplementPage.jsx Rail) lists each use case as a button whose text holds its name.
const railItem = (page, name) => page.locator('[data-implement-rail] button', { hasText: name }).first();
const section = (page) => page.locator('[data-build-next-step]').first();
const sibRow = (page) => (SIB ? page.locator(`[data-next-step-row]:has-text("${SIB}")`) : page.locator('[data-next-step-row]')).first();

async function openFocus(ctx) {
  const { page } = ctx;
  const via = await toBuild(ctx);
  const it = railItem(page, UC); await it.scrollIntoViewIfNeeded().catch(() => {}); await it.waitFor({ timeout: 60000 }); await it.click(); await settle(page, 2500);
  return via;
}

async function next(ctx) {
  const { page } = ctx; let sib = '';
  await row(ctx, 'C16_01_build', 'Home > Get Started > run > Build tab (step 04)', async () => { const via = await toBuild(ctx); return { detail: via, rag: via.startsWith('FALLBACK') ? 'AMBER' : 'PASS', cause: via.startsWith('FALLBACK') ? 'no run link on Get Started' : undefined }; });
  await row(ctx, 'C16_02_focus', 'Select the own built use case in the rail: Open MVP shown (it is live)', async () => {
    const it = railItem(page, UC); await it.scrollIntoViewIfNeeded().catch(() => {}); await it.waitFor({ timeout: 60000 }); await it.click(); await settle(page, 2500);
    const open = await page.getByRole('button', { name: /Open (MVP|App)/ }).count();
    return { detail: `open_mvp_buttons=${open}`, rag: open ? 'PASS' : 'AMBER', cause: open ? undefined : 'own use case shows no Open MVP: is it built (not building/failed)?' };
  });
  await row(ctx, 'C16_03_section', 'REQ-104: "Build next on the same data" lists sibling rows that share tables', async () => {
    await visible(section(page), 60000); await section(page).scrollIntoViewIfNeeded();
    const rows = page.locator('[data-next-step-row]'); const n = await rows.count();
    const txt = (await section(page).innerText()).replace(/\s+/g, ' ');
    appendFileSync(`${out}/section_${ctx.viewport}_${ctx.theme}.txt`, txt.slice(0, 2500) + '\n');
    sib = (await sibRow(page).locator('p').first().innerText().catch(() => '')).trim();
    const shares = /Shares /.test(txt);
    return { detail: `rows=${n} shares=${shares} first="${sib}"`, rag: n && shares ? 'PASS' : 'FAIL', cause: n ? (shares ? undefined : 'rows lack the "Shares <tables>" line') : 'no sibling rows in the section' };
  });
  await row(ctx, 'C16_04_buttons', 'Every sibling row has a highlighted Build Now and a Build custom; they do not overlap', async () => {
    const nr = await page.locator('[data-next-step-row]').count();
    const now = await page.locator('[data-build-now]').count(); const cus = await page.locator('[data-build-custom]').count();
    const style = await page.evaluate(() => { const g = (s) => { const e = document.querySelector(s); if (!e) return null; const c = getComputedStyle(e); return { bg: c.backgroundColor, color: c.color, w: Math.round(e.getBoundingClientRect().width) }; }; return { now: g('[data-build-now]'), custom: g('[data-build-custom]') }; });
    const hi = style.now && style.custom && style.now.bg !== style.custom.bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(style.now.bg);
    const ov = await overlaps(page, '[data-build-next-step]');
    const ok = nr && now === nr && cus === nr && hi && !ov.length;
    return { detail: `rows=${nr} buildNow=${now} buildCustom=${cus} highlighted=${hi} now_bg=${style.now?.bg} custom_bg=${style.custom?.bg} overlaps=${JSON.stringify(ov)}`, rag: ok ? 'PASS' : 'FAIL',
      cause: ok ? undefined : (now !== nr || cus !== nr ? 'a sibling row lacks Build Now or Build custom' : !hi ? 'Build Now is not visually highlighted vs Build custom' : 'REQ-145 overlap/out of viewport') };
  });
  await row(ctx, 'C16_05_nowait', 'Build next shows no wizard until a button is pressed (Build Now is not pressed here)', async () => {
    const d = await page.getByRole('dialog').count(); const t = (await sibRow(page).locator('[data-build-now]').innerText().catch(() => '')).trim();
    return { detail: `dialogs=${d} build_now_label="${t}"`, rag: !d && t === 'Build Now' ? 'PASS' : 'FAIL', cause: d ? 'a dialog is open before any press' : t !== 'Build Now' ? 'label not "Build Now"' : undefined };
  });
  await row(ctx, 'C16_06_custom', 'Build custom on a sibling opens the wizard for that sibling', async () => {
    await sibRow(page).scrollIntoViewIfNeeded(); await click(sibRow(page).locator('[data-build-custom]'));
    const dlg = page.getByRole('dialog').first(); await dlg.waitFor({ timeout: 30000 });
    const t = (await dlg.innerText()).replace(/\s+/g, ' ');
    appendFileSync(`${out}/wizard_${ctx.viewport}_${ctx.theme}.txt`, t.slice(0, 3000) + '\n');
    const named = sib && t.includes(sib);
    const ov = await overlaps(page, '[role=dialog]');
    return { detail: `wizard open; names sibling "${sib}"=${named}; overlaps=${JSON.stringify(ov)}`, rag: named && !ov.length ? 'PASS' : 'FAIL', cause: !named ? 'wizard does not show the sibling use case name' : ov.length ? 'REQ-145 overlap in wizard' : undefined };
  });
  await row(ctx, 'C16_07_cancel', 'Cancel closes the wizard; nothing was built (section still lists the sibling)', async () => {
    const c = page.getByRole('dialog').getByRole('button', { name: /^Cancel$|^Close/ }).first();
    if (await c.count()) await c.click(); else await page.keyboard.press('Escape');
    await settle(page, 1500);
    const discard = page.getByRole('button', { name: /^(Discard|Leave|Yes, cancel|Close without)/ });
    if (await page.getByRole('dialog').count() && await discard.count()) { await discard.first().click(); await settle(page, 1500); }
    const left = await page.getByRole('dialog').count(); const still = await page.locator('[data-next-step-row]').count();
    return { detail: `dialogs left=${left} rows=${still}`, rag: !left && still ? 'PASS' : 'FAIL', cause: left ? 'dialog did not close' : 'sibling row gone after Cancel' };
  });
}

async function now(ctx) {
  const { page } = ctx; const posts = [];
  // RULE 7 on the wire: Build Now has no wizard, so the failure-email field cannot be cleared by hand. The submit body is checked and aborted when any email is set.
  await page.route('**/api/inspire/implement/submit', async (route) => {
    let spec = {}; try { spec = JSON.parse(route.request().postData() || '{}').spec || {}; } catch (e) { /* not json */ }
    const emails = []; const walk = (o, p) => { if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => walk(v, `${p}.${k}`)); else if (/mail/i.test(p) && o) emails.push(`${p}=${o}`); };
    walk(spec, 'spec');
    posts.push({ emails });
    if (emails.length) { note(`RULE 7: aborting submit, emails set: ${emails.join(' ').slice(0, 300)}`); await route.abort(); } else await route.continue();
  });
  page.on('response', async (r) => { const u = new URL(r.url()); if (u.pathname.includes('/implement/submit') && r.request().method() === 'POST') note(`POST submit ${r.status()} ${(await r.text().catch(() => '')).slice(0, 500).replace(/\n/g, ' ')}`); });
  await row(ctx, 'C16_10_focus', 'Home > Get Started > run > Build tab > own built use case', async () => ({ detail: await openFocus(ctx) }));
  await row(ctx, 'C16_11_press', 'Build Now on the sibling: no wizard opens, button shows Building (REQ-104)', async () => {
    await visible(sibRow(page)); await sibRow(page).scrollIntoViewIfNeeded();
    const btn = sibRow(page).locator('[data-build-now]'); await btn.waitFor({ timeout: 20000 });
    await btn.click();
    const spin = await sibRow(page).locator('[data-build-spinner]').first().waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    await page.waitForTimeout(6000);
    const dialogs = await page.getByRole('dialog').count();
    const err = (await sibRow(page).locator('[role=alert]').allInnerTexts().catch(() => [])).join(' ').slice(0, 400);
    const blocked = posts.some((p) => p.emails.length);
    writeFileSync(`${out}/build_now_after_press.txt`, await body(page));
    return { detail: `spinner=${spin} dialogs=${dialogs} submit_posts=${posts.length} rule7_blocked=${blocked} alert="${err}"`, rag: dialogs || err || blocked ? 'FAIL' : posts.length ? 'PASS' : 'AMBER',
      cause: blocked ? 'RULE 7: the App settings carry a failure email; Build Now aborted' : dialogs ? 'Build Now opened a dialog (should build with no wizard)' : err ? `Build Now error: ${err}` : posts.length ? undefined : 'no submit POST seen (preflight refusal or waiting for access?)' };
  }, { settle: 4000 });
  await row(ctx, 'C16_12_progress', 'The sibling shows as building in the rail (progress), then the row leaves Build next', async () => {
    let building = false, gone = false;
    for (let i = 0; i < 20 && !(building && gone); i++) {
      building = building || (await page.locator('[data-implement-rail] [data-building]', { hasText: SIB }).count()) > 0;
      gone = (await page.locator(`[data-next-step-row]:has-text("${SIB}")`).count()) === 0;
      if (!(building && gone)) await page.waitForTimeout(6000);
    }
    return { detail: `building_in_rail=${building} row_left_build_next=${gone}`, rag: building ? 'PASS' : 'FAIL', cause: building ? undefined : 'sibling never showed in the Building group after Build Now' };
  });
}

async function custom(ctx) {
  const { page } = ctx; let built = false;
  await row(ctx, 'C16_20_focus', 'Home > Get Started > run > Build tab > own built use case', async () => ({ detail: await openFocus(ctx) }));
  await row(ctx, 'C16_21_open', 'Build custom on the sibling opens the wizard', async () => {
    await visible(sibRow(page)); await sibRow(page).scrollIntoViewIfNeeded(); await click(sibRow(page).locator('[data-build-custom]'));
    await page.getByRole('dialog').last().waitFor({ timeout: 30000 }); await settle(page, 4000);
  });
  for (let i = 1; i <= 14 && !built; i++) {
    const r = await row(ctx, `C16_${String(21 + i)}_step`, `Wizard step ${i}`, async () => {
      const dlg = page.locator('[role=dialog]').last();
      appendFileSync(`${out}/steps.txt`, `\n=== step${i}\n${(await dlg.innerText()).replace(/\n+/g, ' / ').slice(0, 1800)}\n`);
      // On "Step N of N" the source-table check can still be running and neither Next nor Build it Now is rendered yet: wait for either (not a product stall).
      await dlg.getByRole('button', { name: /^(All Good, Build it Now|Next|Back to summary)/ }).first().waitFor({ timeout: 120000 }).catch(() => {});
      if (await dlg.getByRole('button', { name: 'All Good, Build it Now' }).count()) { built = true; return { detail: 'Build step reached' }; }
      const nx = dlg.getByRole('button', { name: /^(Next|Back to summary)/ }).last();
      for (let k = 0; k < 60 && (await nx.isDisabled()); k++) await page.waitForTimeout(3000);
      if (await nx.isDisabled()) throw new Error('Next stays disabled');
      await nx.click(); await settle(page, 2500);
    }, { settle: 1500 });
    if (r.error) break;
  }
  if (!built) return;
  await row(ctx, 'C16_40_failure_email', 'RULE 7: clear failure emails, assert empty', async () => {
    const dlg = page.locator('[role=dialog]').last();
    const ch = dlg.getByRole('button', { name: 'Change failure emails' }); if (await ch.count()) { await ch.first().click(); await page.waitForTimeout(800); }
    const f = dlg.getByLabel(/^Failure emails/); await f.first().scrollIntoViewIfNeeded();
    const before = await f.first().inputValue().catch(() => '(no input)');
    await f.first().fill(''); await f.first().blur(); await page.waitForTimeout(800);
    for (let k = 0; k < 10; k++) { const rm = dlg.locator('[aria-label^="Remove "]'); if (!(await rm.count())) break; await rm.first().click().catch(() => {}); }
    const after = await f.first().inputValue().catch(() => '(no input)');
    note(`failure emails before="${before}" after="${after}"`);
    if (after !== '') throw new Error(`failure-email field not empty: "${after}"`);
    return { before, after };
  });
  if (a.submit) {
    await row(ctx, 'C16_41_submit', 'All Good, Build it Now (own sibling, emails empty)', async () => {
      const dlg = page.locator('[role=dialog]').last();
      const emails = await dlg.locator('input').evaluateAll((l) => l.filter((x) => x.offsetParent && /mail/i.test(x.getAttribute('aria-label') || x.placeholder || '')).map((x) => `${x.getAttribute('aria-label') || x.placeholder}=${x.value}`));
      if (emails.some((e) => !/=$/.test(e))) throw new Error(`RULE 7: email input not empty at submit: ${JSON.stringify(emails)}`);
      const b = dlg.getByRole('button', { name: 'All Good, Build it Now' });
      for (let k = 0; k < 60 && (await b.isDisabled()); k++) await page.waitForTimeout(3000);
      if (await b.isDisabled()) throw new Error('Build it Now stays disabled');
      await b.click(); await page.waitForTimeout(20000);
      writeFileSync(`${out}/after_submit.txt`, await body(page));
      return { emails };
    }, { settle: 5000 });
  }
}

for (const [viewport, theme] of CELLS) {
  const ctx = await openContext(browser, { viewport, theme }); ctx.viewport = viewport; ctx.theme = theme; ctx.bodies = [];
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 400)}`); });
  try { await ({ next, now, custom })[phase](ctx); } catch (e) { note(`cell ${viewport}/${theme} stopped: ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
