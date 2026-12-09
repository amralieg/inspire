// WS-CUJ-C C17 (single uninstall: REQ-339, REQ-460, REQ-354, REQ-800, REQ-752-c27, REQ-145) and C18 (bulk "Uninstall N Apps": REQ-802).
// Phases (--phase):
//   c17a  NON-DESTRUCTIVE. Home > Get Started > run > Build tab (04) > select --usecase; header layout in the 4-cell matrix (1440 + 390, light + dark);
//         first cell only: click "Uninstall this use case", record [data-uninstall-shared], dialog text -> file, screenshot, CANCEL. Never confirms.
//   c17b  DESTRUCTIVE single uninstall (desktop light only). Needs --usecase and --expect-shared 0; refuses (Cancel) when the shared block exists.
//         Types the use case id the dialog asks for, confirms, waits up to 20 min for [data-uninstalled], records the card state.
//   bulk  DESTRUCTIVE (C18, desktop light only). Ticks --ucs "A|B" with the bulk bar, asserts the dialog lists only those (plus the shared block),
//         confirms, waits up to 30 min for each row, records the final states.
// Args: --session <id> [--usecase "<name>" (c17a default "Coach Underperforming Franchises")] [--expect-shared 0|1] [--shared-with "<name>"]
//       [--ucs "A|B"] [--matrix 0] (c17a: desktop light only)
// Names to uninstall are never defaulted for c17b/bulk. Never run this against use cases WS-CUJ-C did not build (BRIEF rule 2).
import { writeFileSync, appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args(); const out = a.out || process.env.WALK_OUT || '.';
const phase = a.phase || 'c17a';
const session = String(a.session || '');
const DEFAULT_UC = 'Coach Underperforming Franchises';
const UC = String(a.usecase || (phase === 'c17a' ? DEFAULT_UC : '')).trim();
const ours = String(a.ucs || '').split('|').map((s) => s.trim()).filter(Boolean);
const expectShared = a['expect-shared'] === undefined ? null : Number(a['expect-shared']);
const sharedWith = String(a['shared-with'] || '').trim();
const res = results(out, { walk: `cujc_buildlife_uninstall-${phase}`, phase, session, usecase: UC || null, ucs: ours, expectShared, sharedWith: sharedWith || null });
const note = (m) => { const l = `[${new Date().toISOString().slice(11, 19)}] ${m}`; console.log(l); appendFileSync(`${out}/walk.notes`, l + '\n'); };
if (!['c17a', 'c17b', 'bulk'].includes(phase)) throw new Error(`unknown --phase ${phase}`);
if (!session) throw new Error('--session is required');
if (phase !== 'bulk' && !UC) throw new Error('refusing: --usecase is required');
if (phase === 'c17b' && expectShared !== 0) throw new Error('refusing: c17b needs --expect-shared 0 (a non-shared App)');
if (phase === 'bulk' && ours.length < 1) throw new Error('refusing: --ucs needs at least 1 name ("A|B")');
const CELLS = phase !== 'c17a' || a.matrix === '0' ? [['desktop', 'light']] : [['desktop', 'light'], ['desktop', 'dark'], ['phone', 'light'], ['phone', 'dark']];
const browser = await launch();

async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx; const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, opts.settle ?? 1000);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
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
const flat = (s) => String(s).replace(/\s+/g, ' ').trim();

// Home > Get Started > the run (product link when on screen; the hash route is the logged AMBER fallback). Returns the route taken.
async function toRun(ctx) {
  const { page } = ctx;
  await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await click(page.getByRole('button', { name: 'Get Started' }));
  const link = page.locator(`a[href*="${session}"], [data-session-id="${session}"], :text("${session}")`).first();
  if (await link.isVisible().catch(() => false)) { await click(link); return 'product link'; }
  await page.goto(`${APP}/#/review/${encodeURIComponent(session)}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  return 'FALLBACK hash route (no run link found from Get Started)';
}
async function toBuild(ctx) {
  const { page } = ctx; const via = await toRun(ctx);
  await page.getByRole('button', { name: /^04\b/ }).click({ timeout: 60000 }); // step 04 = Build
  await page.locator('[data-implement-rail]').first().waitFor({ timeout: 120000 }); await settle(page, 2500);
  return via;
}
// ImplementPage.jsx Rail: each use case is a button whose text holds its name (same as cujc_buildlife_next.mjs).
const railItem = (page, name) => page.locator('[data-implement-rail] button', { hasText: name }).first();
async function pick(ctx, name) { const it = railItem(ctx.page, name); await it.scrollIntoViewIfNeeded().catch(() => {}); await it.waitFor({ timeout: 60000 }); await it.click(); await settle(ctx.page, 2500); }
const uninstallBtn = (page) => page.getByRole('button', { name: /Uninstall this use case/ });
const confirmDlg = (page) => page.locator('[data-confirm-dialog]').first();

// REQ-752-c27 + REQ-145 on the pinned header (ImplementPage.jsx data-pinned-name): one score box; Vibe/Uninstall/More actions in one row under the
// name and above the value line; no two header buttons overlap; none outside the viewport.
async function headerLayout(page) {
  return page.evaluate(() => {
    const h = document.querySelector('[data-pinned-name]'); if (!h) return { error: 'no [data-pinned-name] header' };
    const vw = document.documentElement.clientWidth; const R = (e) => e.getBoundingClientRect();
    const lab = (e) => (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30);
    const kids = [...h.children]; const nameBox = h.querySelector('h2');
    const actions = kids.find((k) => k !== kids[0] && k.querySelector('button, a[href]'));
    const vibe = h.querySelector('[data-vibe-features]');
    const unin = [...h.querySelectorAll('button')].find((b) => /Uninstall this use case/.test(b.innerText));
    const more = [...h.querySelectorAll('button')].find((b) => /^more\b/i.test(b.getAttribute('aria-label') || b.innerText.trim()));
    const details = h.querySelector('[data-use-case-details]');
    const valueLine = actions ? kids[kids.indexOf(actions) + 1] || null : null;
    const btns = [...h.querySelectorAll('button, a[href]')].filter((e) => e.offsetParent && R(e).width > 0);
    const bad = [];
    for (let i = 0; i < btns.length; i++) {
      const A = R(btns[i]); if (A.right > vw + 1 || A.left < -1) bad.push(`out:${lab(btns[i])}`);
      for (let j = i + 1; j < btns.length; j++) {
        if (btns[i].contains(btns[j]) || btns[j].contains(btns[i])) continue; const B = R(btns[j]);
        if (Math.min(A.right, B.right) - Math.max(A.left, B.left) > 2 && Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 2) bad.push(`${lab(btns[i])} x ${lab(btns[j])}`);
      }
    }
    const mid = (e) => { const r = R(e); return (r.top + r.bottom) / 2; };
    const row = [vibe, unin, more || details].filter(Boolean);
    return {
      scoreBoxes: h.querySelectorAll('[data-score-box]').length, hasVibe: !!vibe, hasUninstall: !!unin, hasMore: !!more, hasDetailsOnly: !more && !!details,
      oneRow: row.length > 1 && Math.max(...row.map(mid)) - Math.min(...row.map(mid)) < 6,
      underName: !!(nameBox && actions && R(actions).top >= R(nameBox).bottom - 1),
      aboveValue: valueLine ? R(actions).bottom <= R(valueLine).top + 1 : null, valueLineText: valueLine ? (valueLine.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 80) : null,
      overlaps: bad.slice(0, 8),
    };
  });
}

async function layoutRows(ctx) {
  await row(ctx, 'C17_01_build', 'Home > Get Started > run > Build tab (04)', async () => { const via = await toBuild(ctx); return { detail: via, rag: via.startsWith('FALLBACK') ? 'AMBER' : 'PASS', cause: via.startsWith('FALLBACK') ? 'no run link on Get Started' : undefined }; });
  await row(ctx, 'C17_02_select', `Select "${UC}" in the rail; header shows the name`, async () => {
    await pick(ctx, UC); const h = flat(await ctx.page.locator('[data-pinned-name] h2').first().innerText());
    if (!h.includes(UC)) throw new Error(`header name is "${h}", expected "${UC}"`);
    return { detail: `header="${h}"` };
  });
  await row(ctx, 'C17_03_header', 'REQ-752-c27: one score box; Vibe/Uninstall/More in one row under the name, above the value line', async () => {
    const L = await headerLayout(ctx.page); if (L.error) throw new Error(L.error);
    const ok = L.scoreBoxes === 1 && L.hasVibe && L.hasUninstall && (L.hasMore || L.hasDetailsOnly) && L.oneRow && L.underName && L.aboveValue !== false;
    return { detail: JSON.stringify(L), layout: L, rag: ok ? (L.hasMore ? 'PASS' : 'AMBER') : 'FAIL',
      cause: ok ? (L.hasMore ? undefined : 'no "More" button in the header: only "Use case details"; check REQ-752-c27 wording') : `score boxes=${L.scoreBoxes}, vibe=${L.hasVibe}, uninstall=${L.hasUninstall}, more=${L.hasMore}, oneRow=${L.oneRow}, underName=${L.underName}, aboveValue=${L.aboveValue}` };
  });
  await row(ctx, 'C17_04_overlap', 'REQ-145: no overlapping header buttons, none outside the viewport', async () => {
    const L = await headerLayout(ctx.page);
    return { detail: `overlaps=${JSON.stringify(L.overlaps)}`, rag: L.overlaps?.length ? 'FAIL' : 'PASS', cause: L.overlaps?.length ? 'REQ-145 overlap/out of viewport' : undefined };
  });
}

// Opens the confirm and records it. Returns the state; never confirms.
async function openConfirm(ctx) {
  const { page } = ctx; const st = {};
  await row(ctx, 'C17_05_confirm', 'Uninstall this use case opens the confirm (REQ-339/460/354); shared-App block recorded', async () => {
    if (await uninstallBtn(page).isDisabled().catch(() => false)) throw new Error('Uninstall this use case is disabled (a run is still active?)');
    await click(uninstallBtn(page)); await visible(confirmDlg(page), 30000);
    const dlg = confirmDlg(page); st.text = await dlg.innerText(); writeFileSync(`${out}/uninstall_dialog_${phase}_${ctx.viewport}_${ctx.theme}.txt`, st.text + '\n');
    st.title = flat(await dlg.locator('h1, h2, h3, [id$="-title"]').first().innerText().catch(() => ''));
    st.sharedCount = await dlg.locator('[data-uninstall-shared]').count();
    st.sharedItems = st.sharedCount ? (await dlg.locator('[data-uninstall-shared] li').allInnerTexts()).map(flat) : [];
    st.sharedText = st.sharedCount ? flat(await dlg.locator('[data-uninstall-shared]').first().innerText()) : '';
    st.stays = /share stays for them/.test(st.text); st.alsoUninstalls = /also uninstalls the use cases that share its App/.test(st.text);
    st.typeId = flat(await dlg.locator('label span.font-mono').first().innerText().catch(() => ''));
    let rag = 'PASS'; let cause;
    if (expectShared === 1) {
      if (!st.sharedCount) { rag = 'FAIL'; cause = '--expect-shared 1 but no [data-uninstall-shared] block (REQ-460)'; }
      else if (sharedWith && !st.sharedItems.some((t) => t.includes(sharedWith))) { rag = 'FAIL'; cause = `shared list ${JSON.stringify(st.sharedItems)} lacks "${sharedWith}"`; }
    } else if (expectShared === 0 && st.sharedCount) { rag = 'FAIL'; cause = `--expect-shared 0 but the block lists ${JSON.stringify(st.sharedItems)}`; }
    const both = st.stays && st.alsoUninstalls;
    return { detail: `title="${st.title}" shared_block=${st.sharedCount} items=${JSON.stringify(st.sharedItems)} stays_for_them_sentence=${st.stays} also_uninstalls_sentence=${st.alsoUninstalls} type_id="${st.typeId}"${both ? ' BOTH conflicting sentences present (compare in the dialog text file)' : ''} | ${flat(st.text).slice(0, 700)}`, rag, cause };
  });
  return st;
}

async function cancelConfirm(ctx) {
  const { page } = ctx;
  await row(ctx, 'C17_06_cancel', 'Cancel closes the confirm; the card is unchanged (nothing uninstalled)', async () => {
    await confirmDlg(page).getByRole('button', { name: 'Cancel' }).click(); await settle(page, 2000);
    const open = await confirmDlg(page).count(); const uninstalled = await page.locator('[data-uninstalled]').count(); const btn = await uninstallBtn(page).count();
    return { detail: `dialog_open=${open} uninstalled_note=${uninstalled} uninstall_button=${btn}`, rag: !open && !uninstalled && btn ? 'PASS' : 'FAIL', cause: open ? 'confirm still open after Cancel' : uninstalled ? 'card shows Uninstalled after Cancel' : !btn ? 'Uninstall button gone after Cancel' : undefined };
  });
}

async function c17a(ctx) {
  await layoutRows(ctx);
  if (ctx.first) { await openConfirm(ctx); await cancelConfirm(ctx); }
}

async function c17b(ctx) {
  const { page } = ctx;
  await layoutRows(ctx);
  const st = await openConfirm(ctx);
  if (st.sharedCount || !st.typeId) { note(`stopping: shared=${st.sharedCount} typeId="${st.typeId}"; Cancel, not confirming`); await cancelConfirm(ctx); throw new Error('refused: shared App block present or no id to type; cancelled'); }
  await row(ctx, 'C17_07_confirm', 'Type the id, confirm: Uninstall queued, then the Uninstalled state (REQ-339/800)', async () => {
    if (!decodeURIComponent(page.url()).includes(session)) throw new Error(`refusing destructive click: page URL does not contain session ${session}: ${page.url().replace(APP, '')}`);
    const dlg = confirmDlg(page); await dlg.getByLabel('Type the use case id to confirm').fill(st.typeId);
    await click(dlg.getByRole('button', { name: new RegExp(`^\\s*Uninstall ${UC.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) }));
    await visible(page.locator('[data-uninstalled]'), 20 * 60 * 1000);
    return { detail: `uninstalled note: ${flat(await page.locator('[data-uninstalled]').first().innerText())}` };
  }, { settle: 2500 });
  await row(ctx, 'C17_08_state', 'Card state after uninstall (product wording recorded)', async () => {
    const hdr = flat(await page.locator('[data-pinned-name]').first().innerText());
    const chip = /Uninstalled|MVP uninstalled/.test(hdr); const ver = await page.locator('[data-uninstalled-version]').count();
    const build = await page.getByRole('button', { name: /Start Use Case MVP with Genie/ }).count();
    writeFileSync(`${out}/card_after_uninstall.txt`, hdr + '\n');
    return { detail: `chip_uninstalled=${chip} uninstalled_version_tag=${ver} build_again_button=${build} | ${hdr.slice(0, 500)}`, rag: chip && ver && build ? 'PASS' : 'FAIL', cause: !(chip && ver && build) ? 'card lacks Uninstalled chip, "vN uninstalled" tag or the Build-again button' : undefined };
  });
}

async function bulk(ctx) {
  const { page } = ctx; const st = {};
  const bar = page.getByRole('toolbar', { name: 'Actions for the selected use cases' });
  const btn = (n) => new RegExp(`^Uninstall ${n} Apps?$`);
  await row(ctx, 'C18_01_review', 'Home > Get Started > run', async () => { const via = await toRun(ctx); return { detail: via, rag: via.startsWith('FALLBACK') ? 'AMBER' : 'PASS' }; });
  // The bulk bar (ValueBulkBar, ResultsPage.jsx:2250) lives on the Review list; if the checkboxes are not there, try the Build tab and log where they were.
  await row(ctx, 'C18_02_select', 'Tick only --ucs with the bulk selection; bar shows Uninstall N Apps (built ones only)', async () => {
    let where = 'Review list';
    const first = page.getByRole('checkbox', { name: `Select ${ours[0]}`, exact: false }).first();
    if (!(await first.isVisible({ timeout: 15000 }).catch(() => false))) { where = 'Build tab (04)'; await page.getByRole('button', { name: /^04\b/ }).click({ timeout: 30000 }).catch(() => {}); await settle(page, 2500); }
    for (const n of ours) { const cb = page.getByRole('checkbox', { name: `Select ${n}`, exact: false }).first(); await cb.scrollIntoViewIfNeeded().catch(() => {}); await cb.check({ force: true }); }
    await settle(page, 800); await bar.waitFor({ timeout: 10000 });
    const ticked = await page.locator('input[data-use-case-select]:checked, input[type=checkbox][aria-label^="Select "]:checked').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')).filter((l) => l && l !== 'Select all'));
    const foreign = ticked.filter((l) => !ours.some((n) => l.includes(n)));
    const b = bar.getByRole('button', { name: /^Uninstall \d+ Apps?$/ }); const hasBtn = await b.count();
    st.barLabel = hasBtn ? flat(await b.first().innerText()) : '';
    return { detail: `where=${where} ticked=${JSON.stringify(ticked)} foreign=${JSON.stringify(foreign)} bar="${flat(await bar.innerText())}" button="${st.barLabel}"`, rag: !foreign.length && hasBtn ? 'PASS' : 'FAIL', cause: foreign.length ? 'a use case outside --ucs is ticked' : !hasBtn ? 'bar has no Uninstall N Apps button (none of the ticked use cases is built?)' : undefined };
  });
  await row(ctx, 'C18_03_dialog', 'Dialog lists ONLY the ticked use cases (REQ-802); shared-App text recorded', async () => {
    await click(bar.getByRole('button', { name: /^Uninstall \d+ Apps?$/ }));
    const dlg = page.locator('[data-uninstall-many]').first(); await visible(dlg, 30000);
    await page.locator('[data-uninstall-rows] li').first().waitFor({ timeout: 60000 });
    const own = (await page.locator('[data-uninstall-rows] [data-uninstall-row]').allInnerTexts()).map(flat);
    const shared = (await page.locator('[data-uninstall-shared] [data-uninstall-row]').allInnerTexts()).map(flat);
    const text = await dlg.innerText(); writeFileSync(`${out}/uninstall_many_dialog.txt`, text + '\n');
    const foreign = own.filter((t) => !ours.some((n) => t.includes(n)));
    st.foreign = foreign; st.own = own; st.shared = shared;
    return { detail: `title="${flat(await dlg.locator('[id="uninstall-many-title"]').innerText().catch(() => ''))}" own=${JSON.stringify(own)} foreign=${JSON.stringify(foreign)} shared_block=${await page.locator('[data-uninstall-shared]').count()} shared=${JSON.stringify(shared)} | ${flat(text).slice(0, 700)}`, rag: !foreign.length && own.length ? 'PASS' : 'FAIL', cause: foreign.length ? 'dialog lists a use case outside --ucs' : !own.length ? 'dialog lists no use case' : undefined };
  });
  if (st.foreign?.length || !st.own?.length) { await page.getByRole('button', { name: 'Cancel' }).first().click().catch(() => {}); throw new Error(`refused: dialog rows not all in --ucs (${JSON.stringify(st.foreign)}); cancelled`); }
  await row(ctx, 'C18_04_confirm', 'Confirm: every row reaches Uninstall queued (up to 30 min)', async () => {
    if (!decodeURIComponent(page.url()).includes(session)) throw new Error(`refusing destructive click: page URL does not contain session ${session}: ${page.url().replace(APP, '')}`);
    const dlg = page.locator('[data-uninstall-many]').first();
    await dlg.getByRole('button', { name: btn(st.own.length) }).click(); await settle(page, 2000);
    const total = await dlg.locator('[data-uninstall-row]').count();
    await page.waitForFunction(() => { const r = [...document.querySelectorAll('[data-uninstall-many] [data-uninstall-row]')]; return r.length && r.every((x) => ['done', 'failed'].includes(x.getAttribute('data-state'))); }, null, { timeout: 30 * 60 * 1000, polling: 5000 });
    const states = await dlg.locator('[data-uninstall-row]').evaluateAll((els) => els.map((e) => `${e.innerText.replace(/\s+/g, ' ').trim()} => ${e.getAttribute('data-state')}`));
    const failed = states.filter((s) => s.endsWith('failed'));
    writeFileSync(`${out}/uninstall_many_final.txt`, states.join('\n') + '\n');
    return { detail: `rows=${total} states=${JSON.stringify(states)}`, rag: failed.length ? 'FAIL' : 'PASS', cause: failed.length ? `row(s) failed: ${JSON.stringify(failed)} (product wording in detail)` : undefined };
  }, { settle: 2500 });
  await row(ctx, 'C18_05_final', 'After the dialog closes: each use case shows the uninstalled state', async () => {
    await page.locator('[data-uninstall-many]').getByRole('button', { name: 'Close' }).click().catch(() => {}); await settle(page, 6000);
    const t = flat(await page.locator('body').innerText()); writeFileSync(`${out}/after_bulk_body.txt`, t.slice(0, 6000) + '\n');
    return { detail: `uninstalled_mentions=${(t.match(/uninstalled/gi) || []).length} (see after_bulk_body.txt and the screenshot; the Build page card of each name is the final judge)`, rag: 'AMBER', cause: 'final per-use-case card state not asserted on the Review list: confirm on the Build tab by hand or a follow-up c17a pass' };
  });
}

for (const [i, [viewport, theme]] of CELLS.entries()) {
  const ctx = await openContext(browser, { viewport, theme }); ctx.viewport = viewport; ctx.theme = theme; ctx.first = i === 0; ctx.bodies = [];
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 400)}`); });
  try { await ({ c17a, c17b, bulk })[phase](ctx); } catch (e) {
    note(`cell ${viewport}/${theme} stopped: ${e.message.slice(0, 200)}`);
    if (!res.rows.some((r) => r.rag === 'FAIL' && r.viewport === viewport && r.theme === theme)) res.rows.push({ id: `${phase}_stopped`, title: 'Phase stopped before its last expected step', viewport, theme, rag: 'FAIL', error: e.message.slice(0, 300), consoleErrors: [], pageErrors: [], badResponses: [], failedRequests: [] });
    res.save();
  }
  await ctx.context.close();
}
res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
