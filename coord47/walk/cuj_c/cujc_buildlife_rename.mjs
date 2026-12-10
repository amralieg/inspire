// C47-CUJ-C22 (REQ-023, REQ-144, REQ-155, REQ-063): rename an own use case; the new name shows ONCE on the Build card, in the wizard header
// and as the generated App title. Matrix 3 viewports x light/dark: the first cell renames (and updates the live App), every other cell is read-only.
// Last step renames back (idempotent: a rerun starting from the new name skips the rename and still ends on the old name).
// Args: --session <id> --uc "<current c47c_ name>" --to "<new c47c_buildlife_ name>" [--update-app 0] [--restore-app 1] [--app-wait <minutes, default 25>]
// Rules: own c47c_ use cases only; the wizard is opened and cancelled, never built from here; the live-App update re-submits the
// stored spec of our own build (failure emails were cleared at its first build, rule 7); run notify_audit.py --fix after the walk.
import { args, APP, launch, openContext, mark, since, settle, results, VIEWPORTS, THEMES } from './walklib.mjs';
const a = args();
const out = a.out || process.env.WALK_OUT || '.';
const session = String(a.session || ''); const OLD = String(a.uc || ''); const NEW = String(a.to || '');
if (!session || (!OLD.startsWith('c47c_') && a.allow_unprefixed !== '1') || !NEW.startsWith('c47c_buildlife_') || OLD === NEW) throw new Error('refusing: need --session, --uc c47c_<own use case>, --to c47c_buildlife_<new name> (different)');
const res = results(out, { walk: 'cujc-buildlife-rename', session, from: OLD, to: NEW });
const note = (m) => console.log(`[rename] ${m}`);
const browser = await launch();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const visible = (loc, ms = 20000) => loc.first().waitFor({ state: 'visible', timeout: ms });
const click = async (loc) => { await loc.first().click(); await settle(loc.page(), 1500); };
const state = { renamed: false, appUpdated: false, appTitleSeen: null };

async function row(ctx, id, title, fn) {
  const { page, log, viewport, theme } = ctx; const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 800);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.save(); note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || ''} ${r.detail || ''}`);
  return r;
}

// Home > Get Started > the run's Review page (product link when on screen; the hash route is the logged fallback).
async function toReview(ctx) {
  const { page } = ctx;
  await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await click(page.getByRole('button', { name: 'Get Started' }));
  const link = page.locator(`a[href*="${session}"], [data-session-id="${session}"], :text("${session}")`).first();
  if (await link.isVisible().catch(() => false)) { await click(link); await settle(page, 3000); return 'product link'; }
  await page.goto(`${APP}/#/review/${encodeURIComponent(session)}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  return 'FALLBACK hash route (no run link found from Get Started)';
}
const toBuild = async (page) => { await click(page.getByRole('button', { name: /^04\b/ })); await visible(page.locator('[data-implement-actions]'), 120000); await settle(page, 1500); };
// Titles equal to a name, visible. row = Review/Build list rows (UseCaseRow.jsx:91 h3[data-row-name]); card = UseCaseNameTitle h3 (UseCaseNameEditor.jsx:11).
const titles = (page, name) => page.evaluate((n) => {
  const vis = (e) => e.offsetParent && e.getBoundingClientRect().width > 0;
  const hs = [...document.querySelectorAll('h3')].filter(vis);
  const own = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim();
  return { row: hs.filter((e) => e.matches('[data-row-name]') && own(e) === n).length, card: hs.filter((e) => !e.matches('[data-row-name]') && own(e) === n).length };
}, name);
// REQ-144/155: the new and old name must never be joined or doubled in any visible title (run together or separated by a space).
const joined = (page, a1, b1) => page.evaluate(([x, y]) => {
  const t = [...document.querySelectorAll('h1,h2,h3,[role=dialog],[data-implement-actions],[data-card-head]')].map((e) => (e.innerText || '').replace(/\s+/g, ' ')).join('\n');
  return [x + y, y + x, x + ' ' + y, y + ' ' + x, x + x, y + y].filter((s) => t.includes(s));
}, [a1, b1]);

async function renameTo(ctx, from, to) {
  const { page } = ctx; const posts = [];
  const h = async (r) => { if (r.url().includes('/usecase-name') && r.request().method() === 'POST') posts.push(`${r.status()} ${(await r.text().catch(() => '')).slice(0, 160)}`); };
  page.on('response', h);
  const t = await titles(page, from);
  if (!t.row) { page.off('response', h); throw new Error(`no visible row titled "${from}" to rename`); }
  const h3 = page.locator('h3[data-row-name]').filter({ hasText: new RegExp(`^${esc(from)}$`) }).first();
  await h3.scrollIntoViewIfNeeded().catch(() => {});
  const pencil = page.getByRole('button', { name: `Rename ${from}`, exact: true });
  if (await pencil.first().isVisible().catch(() => false)) await click(pencil);
  else { note('no visible Rename pencil: using double-click on the title (UseCaseRow.jsx:91)'); await h3.dblclick(); await settle(page, 1500); }
  const input = page.getByLabel(`Use case name for ${from}`, { exact: true });
  await visible(input, 10000);
  await input.fill(to); await input.press('Enter');
  await page.locator('[data-use-case-name-editor]').waitFor({ state: 'detached', timeout: 30000 });
  await page.locator('h3[data-row-name]').filter({ hasText: new RegExp(`^${esc(to)}$`) }).first().waitFor({ timeout: 30000 });
  page.off('response', h);
  return `POST usecase-name: ${posts.join(' | ') || 'none seen'}`;
}

async function readApp(ctx, expect) {
  const { page } = ctx;
  const href = await page.locator('[data-card-asset="app"]').first().getAttribute('href').catch(() => null);
  if (!href) return { rag: 'AMBER', cause: 'no Open App link on the card: this use case has no live App, App title not checkable', detail: 'no app link' };
  const p = await ctx.context.newPage();
  try {
    await p.goto(href, { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(p, 6000);
    const mk = await p.locator('.mark-t b').first().innerText({ timeout: 20000 }).catch(() => null); // generated App shell: app_shell web App.* .mark-t b / document.title
    const dt = await p.title();
    state.appTitleSeen = mk;
    const ok = mk === expect && dt.includes(expect) && !dt.includes(OLD);
    return { detail: `app title="${mk}" document.title="${dt}"`, rag: ok ? 'PASS' : 'FAIL', cause: ok ? undefined : 'generated App title is not exactly the new name (REQ-063/023)' };
  } finally { await p.close(); }
}

const cells = []; for (const v of Object.keys(VIEWPORTS)) for (const t of THEMES) cells.push([v, t]);
let first = true; let lastCtx = null;
for (const [viewport, theme] of cells) {
  const ctx = await openContext(browser, { viewport, theme }); ctx.bodies = [];
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 400)}`); });
  const { page } = ctx; const doRename = first; first = false; lastCtx = ctx;
  try {
    await row(ctx, 'C22_01_review', 'Home > Get Started > run Review', async () => { const via = await toReview(ctx); await visible(page.locator('h3[data-row-name]'), 60000); return { detail: via, rag: via.startsWith('FALLBACK') ? 'AMBER' : 'PASS', cause: via.startsWith('FALLBACK') ? 'run link not found from Get Started; hash route used' : undefined }; });
    if (doRename) {
      await row(ctx, 'C22_02_rename', `Rename "${OLD}" inline on the Review row (REQ-023)`, async () => {
        const t = await titles(page, OLD); const already = !t.row && (await titles(page, NEW)).row;
        if (already) { state.renamed = true; return { detail: 'rerun: already named the new name, rename skipped' }; }
        const detail = await renameTo(ctx, OLD, NEW); state.renamed = true; return { detail };
      });
    }
    await row(ctx, 'C22_03_review_once', 'Review: the new name shows once, old name gone, nothing joined (REQ-023/144)', async () => {
      const n = await titles(page, NEW); const o = await titles(page, OLD); const j = await joined(page, NEW, OLD);
      const ok = n.row === 1 && !o.row && !o.card && !j.length;
      return { detail: `new rows=${n.row} old rows=${o.row} joined=${JSON.stringify(j)}`, rag: ok ? 'PASS' : 'FAIL', cause: ok ? undefined : 'Review row count != 1, old name still shown or names joined' };
    });
    await row(ctx, 'C22_04_build_card', 'Build tab: the card shows the new name once, list row once, old name and joined text absent (REQ-023/144/155)', async () => {
      await toBuild(page);
      const items = page.locator('h3[data-row-name]').filter({ hasText: new RegExp(`^${esc(NEW)}$`) });
      await click(items); // select it so its card shows
      const n = await titles(page, NEW); const o = await titles(page, OLD); const j = await joined(page, NEW, OLD);
      const ok = n.row === 1 && n.card === 1 && !o.row && !o.card && !j.length;
      return { detail: `list rows=${n.row} card titles=${n.card} old=${o.row + o.card} joined=${JSON.stringify(j)}`, rag: ok ? 'PASS' : 'FAIL', cause: ok ? undefined : 'Build page: card or list title not exactly once, old name shown, or names joined' };
    });
    await row(ctx, 'C22_05_wizard', 'Wizard header shows the new name once; open and cancel, never Build (REQ-023)', async () => {
      const btn = page.locator('[data-implement-actions]').getByRole('button', { name: /Start Use Case MVP with Genie|Rebuild|Open MVP/ });
      if (!(await btn.count())) return { rag: 'AMBER', cause: 'no wizard entry button on the selected card', detail: 'no button' };
      await click(btn);
      const dlg = page.getByRole('dialog').first(); await visible(dlg, 30000); await settle(page, 2500);
      const head = await dlg.locator('[data-wizard-header] h2').allInnerTexts();
      const label = (await dlg.getAttribute('aria-label')) || '';
      const j = await joined(page, NEW, OLD);
      const ok = head.length === 1 && head[0].trim() === NEW && !head.join('').includes(OLD) && !j.length;
      await page.keyboard.press('Escape'); await settle(page, 1200);
      if (await page.getByRole('dialog').count()) { const c = page.getByRole('dialog').getByRole('button', { name: /^Cancel$|^Close/ }); if (await c.count()) await c.first().click(); await settle(page, 800); }
      return { detail: `header h2=${JSON.stringify(head)} aria-label="${label}" dialogs left=${await page.getByRole('dialog').count()}`, rag: ok ? 'PASS' : 'FAIL', cause: ok ? undefined : 'wizard header is not exactly the new name once (implementWizard.js caseNameOf class, REQ-023)' };
    });
    if (doRename && a['update-app'] !== '0') {
      await row(ctx, 'C22_06_update_app', 'Update the live App to show the new name (own build, restyle submit), wait for the new version', async () => {
        const upd = page.getByRole('button', { name: /Update the live App to show the new name/ });
        if (!(await upd.count())) {
          const appLink = await page.locator('[data-card-asset="app"]').count();
          return { rag: appLink ? 'PASS' : 'AMBER', cause: appLink ? undefined : 'no live App on this use case', detail: appLink ? 'App already shows this name (no stale-App button)' : 'no live App' };
        }
        await click(upd); state.appUpdated = true;
        const t1 = Date.now(); const lim = Number(a['app-wait'] || 25) * 60000;
        while (Date.now() - t1 < lim) { // the button disappears once the new version is live
          await page.waitForTimeout(30000); await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 3000);
          if (!(await page.getByRole('button', { name: /Update the live App to show the new name/ }).count()) && !(await page.locator('[data-progress-card]').count())) break;
        }
        const left = await page.getByRole('button', { name: /Update the live App to show the new name/ }).count();
        return { detail: `waited ${Math.round((Date.now() - t1) / 60000)} min; stale button left=${left}`, rag: left ? 'FAIL' : 'PASS', cause: left ? 'live App not updated within the wait' : undefined };
      });
    }
    await row(ctx, 'C22_07_app_title', 'Generated App title is the new name (REQ-063)', async () => readApp(ctx, NEW));
  } catch (e) { note(`cell ${viewport}/${theme} stopped: ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}

// Rename back (always), so a rerun starts from the old name; the live App is restored only with --restore-app 1.
{
  const ctx = await openContext(browser, { viewport: 'desktop', theme: 'light' }); ctx.bodies = []; const { page } = ctx;
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 400)}`); });
  try {
    await row(ctx, 'C22_08_rename_back', `Rename back to "${OLD}" (idempotent end)`, async () => {
      await toReview(ctx); await visible(page.locator('h3[data-row-name]'), 60000);
      if ((await titles(page, OLD)).row && !(await titles(page, NEW)).row) return { detail: 'already on the old name' };
      const detail = await renameTo(ctx, NEW, OLD);
      const o = await titles(page, OLD); const n = await titles(page, NEW);
      return { detail: `${detail}; old rows=${o.row} new rows=${n.row}`, rag: o.row === 1 && !n.row ? 'PASS' : 'FAIL', cause: o.row === 1 && !n.row ? undefined : 'rename back did not restore the old name once' };
    });
    if (a['restore-app'] === '1' && state.appUpdated) {
      await row(ctx, 'C22_09_restore_app', 'Update the live App back to the old name', async () => {
        await toBuild(page); await click(page.locator('h3[data-row-name]').filter({ hasText: new RegExp(`^${esc(OLD)}$`) }));
        const upd = page.getByRole('button', { name: /Update the live App to show the new name/ });
        if (!(await upd.count())) return { detail: 'no stale App' };
        await click(upd); return { detail: 'restore submitted (not awaited)' };
      });
    }
  } catch (e) { note(`rename-back stopped: ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
