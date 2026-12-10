// C47-CUJ-C buildlife: Build MVP wizard result places 'inspire' and 'pick' (READ-ONLY exploration, desktop 1440x900 light only).
// Journey per place (fresh wizard each time): Home > Get Started > run > Build tab (04) > use case > Start Use Case MVP with Genie > Advanced build >
// Next to Data & results > Change Result table > pick the place > Next (output-check) > Next ... to the Build step > RULE 7 clear failure emails > Cancel.
// HARD STOP: never presses All Good, Build it Now, Request Access, Create, Grant or Uninstall (go() throws before any such click). Never builds.
// Records every /api/inspire/implement/* call (method, status, first 600 chars of the body) per row in results.json and net_<place>.txt.
// Args: --session <id> --uc "<use case title>" [--ucid AI006UC002] [--places inspire,pick] [--pickschema c47_walk]
import { writeFileSync, appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args(); const out = a.out || process.env.WALK_OUT || '.';
const session = String(a.session || '').trim();
const UC = String(a.uc || 'Flag Duplicate Sales Entries').trim();
const UCID = String(a.ucid || 'AI006UC002').trim();
const PLACES = String(a.places || 'inspire,pick').split(',').map((s) => s.trim()).filter(Boolean);
const PICK_SCHEMA = String(a.pickschema || 'c47_walk').trim();
if (!session) throw new Error('--session is required');
const res = results(out, { walk: 'cujc_buildlife_place', session, uc: UC, ucid: UCID, places: PLACES });
const note = (m) => { const l = `[${new Date().toISOString().slice(11, 19)}] ${m}`; console.log(l); appendFileSync(`${out}/walk.notes`, l + '\n'); };
const browser = await launch();

// HARD STOP guard: every click goes through go(); a forbidden control throws before the click.
const FORBIDDEN = /Build it Now$|^\s*Request Access|^\s*Grant\b|^\s*Create\b|Uninstall/i;
async function go(loc, settleMs = 1500) {
  const el = loc.first();
  const parts = [(await el.innerText().catch(() => '')).trim(), ((await el.getAttribute('aria-label').catch(() => '')) || '').trim()];
  const bad = parts.find((t) => FORBIDDEN.test(t) || /Build it Now$/.test(t));
  if (bad) throw new Error(`HARD STOP: refusing to click "${bad.slice(0, 80)}"`);
  await el.click(); await settle(loc.page(), settleMs);
}
const body = (page) => page.locator('body').innerText();
const dlgOf = (page) => page.locator('[role=dialog]').last();

async function row(ctx, id, title, fn) {
  const { page, log, viewport, theme } = ctx; const m = mark(log); const b0 = ctx.bodies.length; const n0 = ctx.net.length;
  const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 1000);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.net = ctx.net.slice(n0);
  r.createSchemaFired = r.net.some((x) => /\/implement\/create-schema$/.test(x.path));
  r.url = page.url().replace(APP, '');
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'console/4xx-5xx in this row: judge expected-vs-defect from badBodies; row stays FAIL by rule');
  appendFileSync(`${out}/net_${ctx.place}.txt`, `\n=== ${id} ${title}\n` + r.net.map((x) => `${x.method} ${x.path}${x.query} -> ${x.status}\n  req: ${x.req}\n  res: ${x.res}`).join('\n') + '\n');
  res.rows.push(r); res.save();
  note(`${r.rag} ${id} ${r.error || r.detail || ''} net=${r.net.length} createSchema=${r.createSchemaFired} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}

async function newCtx(place) {
  const ctx = await openContext(browser, { viewport: 'desktop', theme: 'light' }); ctx.place = place; ctx.bodies = []; ctx.net = [];
  const host = new URL(APP).host;
  ctx.page.on('response', async (r) => {
    const u = new URL(r.url()); if (u.host !== host) return;
    const resBody = (await r.text().catch(() => '')).slice(0, 600);
    if (r.status() >= 400) ctx.bodies.push(`${r.status()} ${u.pathname}: ${resBody.slice(0, 400)}`);
    if (u.pathname.startsWith('/api/inspire/implement/')) {
      ctx.net.push({ method: r.request().method(), path: u.pathname, query: u.search.replace(/\bsession_id=\d+&?/, '').slice(0, 200), status: r.status(), req: (r.request().postData() || '').slice(0, 300), res: resBody });
    }
  });
  return ctx;
}

// Home > Get Started > the run (product link; the hash route is a logged fallback) > Build tab > use case > wizard.
async function openWizard(ctx) {
  const { page } = ctx; let via = 'product link';
  await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await go(page.getByRole('button', { name: 'Get Started' }), 2500);
  const link = page.locator(`a[href*="${session}"], [data-session-id="${session}"], :text("${session}")`).first();
  if (await link.isVisible().catch(() => false)) await go(link, 2500);
  else { via = 'FALLBACK hash route (no run link found from Get Started)'; await page.goto(`${APP}/#/review/${encodeURIComponent(session)}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000); }
  await go(page.getByRole('button', { name: /^04\b/ }));
  await page.locator('[data-implement-rail]').first().waitFor({ timeout: 120000 });
  const it = page.locator('[data-implement-rail] button', { hasText: UC }).first();
  await it.scrollIntoViewIfNeeded().catch(() => {}); await it.waitFor({ timeout: 60000 }); await go(it, 2500);
  const start = page.getByRole('button', { name: /Start Use Case MVP with Genie/ });
  const labelNow = (await start.count()) ? 'Start Use Case MVP with Genie' : 'Rebuild';
  await go((await start.count()) ? start : page.getByRole('button', { name: /Rebuild/ }), 4000);
  await dlgOf(page).waitFor({ timeout: 30000 });
  return `${via}; button=${labelNow}`;
}

const dump = async (page, name) => appendFileSync(`${out}/steps.txt`, `\n=== ${name}\nTEXT: ${(await dlgOf(page).innerText().catch(() => '')).replace(/\n+/g, ' / ').slice(0, 2500)}\n`);

// Permission Required: record the text, press Try again once (copied from cujc_setup31 --phase build). Never any grant/request button.
async function permission(page, tag, found) {
  const perm = page.locator('[role=dialog]:has-text("Permission Required")');
  if (!(await perm.count())) return;
  await perm.last().getByText('Advanced').first().click().catch(() => {}); await page.waitForTimeout(1000);
  const t = await perm.last().innerText().catch(() => '');
  writeFileSync(`${out}/permission_${tag}.txt`, t); found.push(t.replace(/\n+/g, ' / ').slice(0, 300));
  await go(perm.last().getByRole('button', { name: 'Try again' }), 500).catch(() => {}); await page.waitForTimeout(15000);
  writeFileSync(`${out}/permission_${tag}_after_retry.txt`, await body(page));
  if (await page.locator('[role=dialog]:has-text("Permission Required")').count()) {
    found.push('still open after Try again'); await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(800);
  }
}

// On the Data & results step: open the Result table fold, switch to `place`.
async function setPlace(page, place, info) {
  const dlg = dlgOf(page);
  const open = dlg.locator('[data-fold-open][aria-label="Change Result table"]');
  if (await open.count()) await go(open, 1500);
  const change = dlg.getByRole('button', { name: 'Change result table' });
  if (await change.count()) await go(change, 1500);
  info.optionsShown = await dlg.locator('input[name="result-place"]').evaluateAll((l) => l.map((x) => `${x.value}${x.checked ? '*' : ''}`));
  info.tableBefore = await dlg.locator('[data-result-table]').first().getAttribute('data-result-table').catch(() => '');
  const radio = dlg.locator(`input[name="result-place"][value="${place}"]`);
  if (!(await radio.count())) { info.placeAbsent = true; info.note = (await dlg.locator('[data-place-note]').innerText().catch(() => '')).slice(0, 400); return; }
  await radio.first().check(); await settle(page, 2500);
  if (place === 'pick') {
    const sel = dlg.locator('[aria-label="Result table catalog and schema"] select').first();
    if (await sel.count()) {
      await sel.waitFor({ timeout: 20000 }).catch(() => {});
      for (let k = 0; k < 15 && (await sel.locator('option[disabled]').count()); k++) await page.waitForTimeout(1000);
      const opts = await sel.locator('option').evaluateAll((l) => l.map((o) => o.value).filter((v) => v && v !== '__loading__'));
      info.schemaOptions = opts.slice(0, 30);
      const want = opts.includes(PICK_SCHEMA) ? PICK_SCHEMA : opts[0];
      if (want) { await sel.selectOption(want); info.pickedSchema = want; await settle(page, 2500); }
    } else info.note = 'no schema select (typed inputs)';
  }
  info.tableAfter = await dlg.locator('[data-result-table]').first().getAttribute('data-result-table').catch(() => '');
  info.checkText = (await dlg.locator('[aria-label="Result table check"]').innerText().catch(() => '')).replace(/\n+/g, ' / ');
}

async function walkPlace(place) {
  const ctx = await newCtx(place); const { page } = ctx; const P = `PL_${place}`;
  let reached = false; const perms = []; const info = {};
  try {
    await row(ctx, `${P}_01_open`, 'Home > Get Started > run > Build tab (04) > Start Use Case MVP with Genie opens the wizard', async () => ({ detail: await openWizard(ctx) }));
    if (res.rows.at(-1).error) return;
    for (let i = 1; i <= 14 && !reached; i++) {
      const id = `${P}_${String(10 + i)}_step`; let stepKind = '';
      await row(ctx, id, `Wizard step ${i}`, async () => {
        await dump(page, `${place} step${i}`);
        await permission(page, `${place}_${i}`, perms);
        const dlg = dlgOf(page);
        if (await dlg.getByRole('button', { name: 'All Good, Build it Now' }).count()) { reached = true; stepKind = 'build'; return { detail: 'Build step reached (button is only inspected, never clicked)', rag: 'PASS' }; }
        if (await dlg.locator('[data-build-choice="advanced"]').count()) {
          stepKind = 'how'; await go(dlg.locator('[data-build-choice="advanced"] input'), 1500);
          const nxHow = dlg.getByRole('button', { name: /^(Next|Back to summary)/ }).last();
          for (let k = 0; k < 20 && (await nxHow.isDisabled()); k++) await page.waitForTimeout(3000);
          await go(nxHow, 2500); // choosing is not enough: press Next, else this step repeats forever
          return { detail: 'chose Advanced MVP build settings, pressed Next' };
        }
        if (await dlg.locator('[data-fold-open][aria-label="Change Result table"]').count() || await dlg.locator('input[name="result-place"]').count()) {
          stepKind = 'results'; await setPlace(page, place, info);
          const note2 = `place=${place} options=${JSON.stringify(info.optionsShown)} table ${info.tableBefore} -> ${info.tableAfter || '(absent)'}`;
          // Next runs the write check for 'inspire'/'pick'; wait for it and record what it says.
          const nx = dlg.getByRole('button', { name: /^(Next|Back to summary)/ }).last();
          for (let k = 0; k < 60 && (await nx.isDisabled()); k++) await page.waitForTimeout(3000);
          await go(nx, 6000);
          info.afterNext = (await dlgOf(page).innerText().catch(() => '')).replace(/\n+/g, ' / ').slice(0, 800);
          return { detail: note2, info: { ...info }, rag: info.placeAbsent ? 'AMBER' : 'PASS', cause: info.placeAbsent ? `place ${place} is not offered (blocked/unnamed): ${info.note}` : undefined };
        }
        const nx = dlg.getByRole('button', { name: /^(Next|Back to summary)/ }).last();
        for (let k = 0; k < 60 && (await nx.isDisabled()); k++) await page.waitForTimeout(3000);
        if (await nx.isDisabled()) throw new Error('Next stays disabled: ' + (await dlg.innerText()).slice(-500).replace(/\n+/g, ' / '));
        await go(nx, 2500); return {};
      });
      const last = res.rows.at(-1);
      if (last.error) break;
    }
    if (reached) {
      await row(ctx, `${P}_20_build_state`, 'Build step: readiness / preflight / output check results, Permission Required, button state', async () => {
        const dlg = dlgOf(page);
        const btn = dlg.getByRole('button', { name: 'All Good, Build it Now' });
        for (let k = 0; k < 20 && (await btn.isDisabled()); k++) await page.waitForTimeout(3000);
        const enabled = !(await btn.isDisabled());
        const txt = await dlg.innerText(); writeFileSync(`${out}/build_step_${place}.txt`, txt);
        await permission(page, `${place}_build`, perms);
        const pf = ctx.net.filter((x) => /preflight|readiness|output-check/.test(x.path)).map((x) => `${x.method} ${x.path} ${x.status} ${x.res.slice(0, 200)}`);
        return { detail: `buildEnabled=${enabled}; permissionRequired=${perms.length ? 'yes' : 'no'}; checks=${pf.length}`, buildEnabled: enabled, permissionText: perms, checkSummary: pf, rag: enabled ? 'PASS' : 'AMBER', cause: enabled ? undefined : 'All Good, Build it Now is disabled: see build_step_*.txt and net_*.txt' };
      });
      await row(ctx, `${P}_30_failure_email`, 'RULE 7: clear failure emails, assert empty', async () => {
        const dlg = dlgOf(page);
        const ch = dlg.getByRole('button', { name: 'Change failure emails' }); if (await ch.count()) { await go(ch, 800); }
        const f = dlg.getByLabel(/^Failure emails/);
        if (!(await f.count())) return { detail: 'no failure-email field shown', before: '(none)', after: '(none)' };
        await f.first().scrollIntoViewIfNeeded();
        const before = await f.first().inputValue().catch(() => '(no input)');
        await f.first().fill(''); await f.first().blur(); await page.waitForTimeout(800);
        for (let k = 0; k < 10; k++) { const rm = dlg.locator('[aria-label^="Remove "]'); if (!(await rm.count())) break; await rm.first().click().catch(() => {}); }
        const after = await f.first().inputValue().catch(() => '(no input)');
        note(`failure emails before="${before}" after="${after}"`);
        if (after !== '') throw new Error(`failure-email field not empty: "${after}"`);
        return { before, after };
      });
    } else {
      await row(ctx, `${P}_19_not_reached`, 'Build step was never reached: this place is NOT explored', async () => { throw new Error('Build step not reached in 14 wizard steps; see steps.txt and the step shots'); });
    }
  } finally {
    await row(ctx, `${P}_90_close`, 'Close the wizard (Cancel / Escape); nothing was built', async () => {
      const dlg = dlgOf(page); const cancel = dlg.getByRole('button', { name: /^Cancel$/ });
      if (await cancel.count()) await go(cancel, 1500); else { await page.keyboard.press('Escape'); await page.waitForTimeout(1500); }
      if (await page.locator('[role=dialog]:has-text("Discard"), [role=dialog]:has-text("Leave")').count()) {
        const leave = page.locator('[role=dialog]').last().getByRole('button', { name: /Discard|Leave|Yes|Close/ });
        if (await leave.count()) await go(leave, 1000);
      }
      return { detail: `dialogs left open=${await page.locator('[role=dialog]').count()}` };
    }).catch(() => {});
    await ctx.context.close();
  }
}

for (const place of PLACES) {
  try { await walkPlace(place); } catch (e) { note(`place ${place} stopped: ${String(e.message).slice(0, 200)}`); }
}
res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
