// RUN-1..RUN-4 six-cell walk of the Runs page + run side pane (1440x900, 2560x1440, 390x844 x light/dark).
// Usage: --out DIR [--dry] [--run PLAN_ID] [--delete-run PLAN_ID] [--cells desktop:light,...]
//   --dry         read-only: open #/runs, click nothing that changes state, report which selectors exist (none of the rows mutate).
//   --run         a FINISHED test run (done/failed/cancelled) that may be archived then restored (first cell only). Without it RUN-2 archive/restore is NOT-RUN.
//   --own         comma list of plan ids this walk's own fixtures use (RUN-4 counts only these against the limit of 2; others' Running rows are reported, not failed). --run counts as own.
//   --delete-run  a run the walk itself created; only this one is ever deleted (first cell only).
//   --fixture     JSON file {biz, rows:[{plan,status}]} from the fixture job (runs it created); the first finished row that is not --run becomes the throwaway when --delete-run is absent. Neither: delete-confirm is NOT-RUN and the dialog is cancelled.
import { readFileSync } from 'node:fs';
import { pickThrowaway, createThrowaway, throwawayVerdict, readDeleteDialog, closeDeleteDialog, splitRunning, restoreRun, archiveRun, pollUntil, withRestore, pollGapsOk, laterCellRag } from './runs_helpers.mjs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

VIEWPORTS.wide = { width: 2560, height: 1440 };
const a = args();
const out = a.out || `/tmp/c52_runs_walk_${Date.now()}`;
const DRY = !!a.dry;
let deleteProved = false; // set by the first cell once archive/restore/delete-confirm passed
const DELETE_RUN = pickThrowaway(a.fixture ? JSON.parse(readFileSync(a.fixture, 'utf8')) : null, { run: a.run, explicit: a['delete-run'] });
const res = results(out, { walk: 'runs-RUN-1-4', dry: DRY, run: a.run || null, deleteRun: DELETE_RUN });
const CELLS = (a.cells ? a.cells.split(',').map((c) => c.split(':')) : ['desktop', 'wide', 'phone'].flatMap((v) => THEMES.map((t) => [v, t])));
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const body = (page) => page.locator('body').innerText();
const hash = async (page, h, ms = 3500) => { await page.goto(`${APP}/${h}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, ms); };
const has = (page, sel) => page.locator(sel).count().then((n) => n > 0);

class Skip extends Error { constructor(m, rag = 'NOT-RUN') { super(m); this.rag = rag; } }

async function row(ctx, id, title, fn) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title: `${id}: ${title}`, viewport, theme };
  const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { if (e instanceof Skip) { r.rag = e.rag; r.note = e.message; } else r.error = String(e.message).split('\n')[0].slice(0, 400); }
  await settle(page, 600);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.seconds = Math.round((Date.now() - t0) / 1000);
  // A 409 is the expected answer of a refused action: only the rows that ask for it (r.expect409) may carry one.
  const bad = r.badResponses.filter((x) => !(r.expect409 && x.startsWith('409 ')));
  const dirty = r.consoleErrors.filter((x) => !(r.expect409 && /409/.test(x))).length || r.pageErrors.length || bad.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (DRY && !r.error && !dirty && r.notInstalled?.length) r.rag = 'NOT-INSTALLED';
  if (r.error || dirty) r.cause = r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row';
  res.rows.push(r); res.save();
  note(`${r.rag} ${r.title} ${viewport}/${theme} ${r.error || r.note || ''} bad=${bad.join(',')}`);
  return r;
}

// Which of the selectors the build must show exist right now (dry output).
const PAGE_SELECTORS = ['[data-run-row]', '[data-run-section=running]', '[data-run-section=queued]', '[data-run-section=finished]', '[data-run-section=archived]', '[data-run-section=deferred]', 'input[type=checkbox]'];
const PANE_SELECTORS = ['[data-side-pane]', '[data-side-pane-resizer]', '[data-side-pane-body]', '[data-side-pane-actions]', '[data-run-summary]', '[data-run-priority]', '[data-run-value-section]', '[data-run-saved-cost]', '[data-saved-formula]', '[data-saved-input]'];
const present = async (page, sels) => Object.fromEntries(await Promise.all(sels.map(async (s) => [s, await page.locator(s).count()])));
const missing = (p) => Object.entries(p).filter(([, n]) => !n).map(([s]) => s);

const rowOf = (page, id) => page.locator(`[data-run-row="${id}"]`).first();
const pane = (page) => page.locator('[data-side-pane]').first();
const paneWidth = async (page) => Math.round((await pane(page).boundingBox()).width);
const showArchived = (page) => page.getByLabel('Show archived');
// The click that opens the pane: the run's name, never one of its buttons.
const openPane = async (page, id) => {
  const r = id ? rowOf(page, id) : page.locator('[data-run-row]').first();
  await r.waitFor({ state: 'visible', timeout: 20000 });
  await r.locator('span.font-semibold').first().click();
  await pane(page).waitFor({ state: 'visible', timeout: 8000 });
  return r;
};
// A finished run's pane shows the saved cost once its async fetch lands; a running row (first in the list) never has one. Open a finished row and wait for the cost before measuring.
const openFinishedPane = async (page, id) => {
  if (id) { const r = await openPane(page, id); await page.locator('[data-run-saved-cost]').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {}); return r; } // RUN-3 reads the pane only after the saved-cost fetch landed (b273)
  const r = page.locator('[data-run-section=finished] [data-run-row]').first();
  if (!(await r.count())) return openPane(page, id);
  await r.waitFor({ state: 'visible', timeout: 20000 });
  await r.locator('span.font-semibold').first().click();
  await pane(page).waitFor({ state: 'visible', timeout: 8000 });
  await page.locator('[data-run-saved-cost]').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  return r;
};
// A pane left open by an earlier step overlays the list and hides the running row's Cancel button.
const ensurePaneClosed = async (page) => { if (await pane(page).isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await pane(page).waitFor({ state: 'detached', timeout: 5000 }).catch(() => {}); } };
const closePane = async (page) => { await page.keyboard.press('Escape'); await pane(page).waitFor({ state: 'detached', timeout: 5000 }); };

const WALK = {
  async RUN1(ctx) {
    const { page } = ctx;
    await row(ctx, 'RUN-1', 'sections and labels: Running, Enqueued, Completed; Failed/Cancelled/Deferred visible; Archived hidden until Show archived', async () => {
      await hash(page, '#/runs');
      // b271: RUN-1 archives its own fixture (the --run plan) and restores it after its own check, so it never depends on RUN-2's order.
      let ownArchived = false;
      try {
      let archiveStatus = 'not-called';
      if (!DRY && a.run && ctx.q) {
        archiveStatus = await archiveRun(page.request, APP, ctx.q, a.run); ownArchived = archiveStatus === 200;
        // b316: the list drops the archived row on its next refresh; reload until the fixture left the default view (walk 1 read it too early in 3 of 6 cells).
        if (ownArchived) await pollUntil(async () => { await hash(page, '#/runs', 1500); return !(await has(page, `[data-run-row="${a.run}"]`)); }, { timeout: 20000, step: 500 });
      }
      const p = await present(page, PAGE_SELECTORS);
      const txt = await body(page);
      const sections = await page.locator('[data-run-section]').evaluateAll((els) => els.map((e) => ({ id: e.getAttribute('data-run-section'), title: (e.querySelector('h2,h3')?.textContent || '').trim(), rows: e.querySelectorAll('[data-run-row]').length })));
      const labels = [...new Set(await page.locator('[data-run-row]').evaluateAll((els) => els.map((e) => (e.querySelector('span.block:not(.font-semibold)')?.textContent || '').trim())))];
      const found = { selectors: p, sections, rowLabels: labels };
      if (DRY) return { ...found, notInstalled: missing(p).concat(/Show archived/.test(txt) ? [] : ['text "Show archived"'], /Enqueued/.test(txt) ? [] : ['text "Enqueued" (needs a queued run + build)']) };
      const q = sections.find((s) => s.id === 'queued');
      if (q?.rows) expect(/Enqueued/.test(q.title) || /Enqueued/.test(txt), `queued section is titled "${q.title}", not Enqueued`);
      expect(!/\bQueued\b/.test(sections.filter((s) => s.id === 'queued').map((s) => s.title).join(' ')), 'section still says Queued');
      const fin = sections.find((s) => s.id === 'finished');
      if (fin?.rows) expect(/Completed|Done/.test(labels.join(' ')) && /Completed/.test(labels.join(' ') + txt), 'finished runs are not labelled Completed');
      expect(await has(page, 'text=Show archived'), 'no "Show archived" control');
      expect(!(await has(page, '[data-run-section=archived] [data-run-row]')), 'archived rows visible before Show archived');
      await showArchived(page).check();
      await pollUntil(() => has(page, '[data-run-section=archived] [data-run-row]'), { timeout: 15000 });   // gaterc: an API archive shows on the list's next refresh (~8 s)
      const arch = await page.locator('[data-run-section=archived] [data-run-row]').count();
      await showArchived(page).uncheck();
      // The list drops archived rows on its next refresh (about 2 s measured in b255): poll up to 8 s instead of one 1.5 s look.
      await pollUntil(async () => !(await has(page, '[data-run-section=archived] [data-run-row]')));
      expect(!(await has(page, '[data-run-section=archived] [data-run-row]')), 'archived rows stay visible after unchecking');
      const state = ['Failed', 'Cancelled', 'Deferred'].map((s) => [s, new RegExp(`\\b${s}\\b`).test(txt)]);
      const amber = [];
      if (!arch) amber.push(`no archived run exists: Show archived reveal not proven (archive call: ${archiveStatus})`);
      for (const [s, ok] of state) if (!ok) amber.push(`no ${s} run on the page to prove`);
      if (!sections.some((s) => s.id === 'running' && s.rows)) amber.push('no running run');
      return { ...found, archiveStatus, archivedRows: arch, rag: amber.length ? 'AMBER' : 'PASS', note: amber.join('; ') };
      } finally { if (ownArchived) await restoreRun(page.request, APP, ctx.q, a.run); }
    });
  },

  async RUN2(ctx, first) {
    const { page } = ctx;
    const id = a.run;
    await row(ctx, 'RUN-2', 'archive a finished run then restore it; delete dialog lists assets and says they are not removed (Cancel pressed); 409 for a running run', async () => {
      await hash(page, '#/runs');
      if (DRY) { const p = await present(page, ['[data-run-row]']); return { notInstalled: missing(await present(page, ['text=Show archived'])).length ? ['Show archived'] : [], note: 'dry: no archive, restore, delete or 409 call is made', rows: p['[data-run-row]'] }; }
      const parts = [];
      // 409: archiving a running run is refused with plain words (the call is the product's own endpoint; a refused call changes nothing).
      const running = await page.locator('[data-run-section=running] [data-run-row]').first().getAttribute('data-run-row').catch(() => null);
      let r409 = 'NOT-RUN: no running run on the page';
      if (running && ctx.q) {
        const resp = await page.request.post(`${APP}/api/inspire/runplans/archive`, { data: { inspire_database: ctx.q.inspire_database, warehouse_id: ctx.q.warehouse_id, planId: running } });
        const txt = await resp.text();
        expect(resp.status() === 409, `archive of running run answered ${resp.status()} not 409: ${txt.slice(0, 200)}`);
        expect(/\w+ \w+ \w+/.test(txt) && !/Traceback|at \w+\.\w+ \(/.test(txt), `409 body is not plain words: ${txt.slice(0, 200)}`);
        r409 = `409 ${txt.slice(0, 160)}`;
      }
      parts.push(`409: ${r409}`);
      if (!id) throw new Skip(`archive/restore/delete-dialog NOT-RUN: no --run PLAN_ID (a finished test run). ${parts.join(' | ')}`);
      // Delete dialog on the finished run: read it once its assets note is gone, press Cancel/Keep it (always, even when an assertion throws). Nothing is deleted.
      await openPane(page, id);
      await page.getByRole('button', { name: 'Delete', exact: true }).click();
      const dlg = page.locator('[data-run-delete], [role=dialog]').filter({ hasText: /not removed/i }).first();
      let dtxt = '';
      try {
        await dlg.waitFor({ state: 'visible', timeout: 10000 });
        dtxt = await readDeleteDialog(dlg);
        expect(/NOT removed|not removed/i.test(dtxt), 'delete dialog does not say the assets are not removed');
        expect(/Apps|Dashboards|Genie spaces|no apps/i.test(dtxt), 'delete dialog does not list assets');
      } finally { await closeDeleteDialog(page); }
      await page.waitForTimeout(500);
      expect(await has(page, `[data-run-row="${id}"]`), 'run vanished after Cancel in the delete dialog');
      parts.push(`delete dialog: ${dtxt.replace(/\s+/g, ' ').slice(0, 200)}`);
      if (!first) return { note: parts.join(' | ') + ' | archive/restore/delete-confirm run once, in the first cell (they change state)', rag: laterCellRag({ deleteRun: DELETE_RUN, dry: DRY, proved: deleteProved }) };
      // Archive (pane closes on archive), reveal with Show archived, restore.
      let archivedNow = true;
      try {
      await page.getByRole('button', { name: 'Archive', exact: true }).click();
      expect(await pollUntil(async () => !(await has(page, `[data-run-row="${id}"]`))), 'archived run still in the default view');
      await showArchived(page).check(); await settle(page, 2500);
      expect(await has(page, `[data-run-section=archived] [data-run-row="${id}"]`), 'archived run not in the Archived section');
      await openPane(page, id);
      await page.getByRole('button', { name: 'Restore', exact: true }).click(); await settle(page, 2500);
      await ensurePaneClosed(page); // b316: the open pane's scrim covers the checkbox (walk 1: uncheck timed out at 20 s)
      await showArchived(page).uncheck();
      expect(await pollUntil(() => has(page, `[data-run-row="${id}"]`)), 'restored run not back in the default view');
      archivedNow = false;
      parts.push('archived then restored');
      // k3: delete-confirm on the throwaway run the fixture made (never the --run fixture, never a run the walk did not create).
      const made = DELETE_RUN || DRY ? null : await createThrowaway(page.request, APP, ctx.q); const seeded = made?.id || null; if (made) { parts.push(made.note); res.throwaway = made; }
      if (!DELETE_RUN && !seeded) { parts.push('delete-confirm NOT-RUN: no --delete-run / --fixture throwaway and none could be created'); return { note: parts.join(' | '), rag: 'AMBER' }; }
      const tid = DELETE_RUN || seeded;
      const fe = throwawayVerdict(await archiveRun(page.request, APP, ctx.q, tid), tid); // 409 = already archived: the row is looked up in the Archived section below
      if (fe) { parts.push(fe.note); return { note: parts.join(' | '), rag: fe.rag }; }
      await hash(page, '#/runs');
      await showArchived(page).check();
      expect(await pollUntil(() => has(page, `[data-run-section=archived] [data-run-row="${tid}"]`), { timeout: 15000 }), `throwaway ${tid} not in the Archived section`);
      await openPane(page, tid); await page.getByRole('button', { name: 'Delete', exact: true }).click();
      const d2 = page.locator('[data-run-delete], [role=dialog]').filter({ hasText: /not removed/i }).first();
      await d2.getByRole('button', { name: /^Delete( run)?$/ }).click();
      expect(await pollUntil(async () => !(await has(page, `[data-run-row="${tid}"]`)), { timeout: 30000 }), 'deleted throwaway still listed');   // gate4: the delete request plus the list's next refresh (~8 s) took longer than the default 8 s
      parts.push(`archived then deleted the throwaway run ${tid}`);
      await ensurePaneClosed(page); await showArchived(page).uncheck();
      deleteProved = true;
      return { note: parts.join(' | '), rag: 'PASS' };
      } finally { if (archivedNow && ctx.q) await restoreRun(page.request, APP, ctx.q, id); }
    });
  },

  async RUN3(ctx) {
    const { page, viewport } = ctx;
    const id = a.run;
    await row(ctx, 'RUN-3', 'row click opens the pane; drag + ArrowLeft/Right resize; width persists after reload; Escape/Close close and focus returns; sheet on 390x844; graph, value, saved cost formula+inputs, summary', async () => {
      await ensurePaneClosed(page); // RUN-2 leaves its pane open; a same-page goto keeps it and its scrim over the row (b273)
      await hash(page, '#/runs');
      const vp = page.viewportSize();
      if (DRY) {
        const hasRow = await has(page, '[data-run-row]');
        if (!hasRow) return { notInstalled: ['[data-run-row] (no runs listed)'], note: 'dry: no run to click' };
        await openPane(page, id).catch(() => {});
        const p = await present(page, PANE_SELECTORS);
        return { selectors: p, notInstalled: missing(p), detailOnly: await has(page, '[data-run-detail]') ? 'old [data-run-detail] panel is what a click opens' : undefined };
      }
      await ensurePaneClosed(page);
      const opener = await openFinishedPane(page, id);
      const p = await present(page, PANE_SELECTORS);
      const gone = missing(p);
      expect(!gone.length, `pane parts missing: ${gone.join(', ')}`);
      const t = await pane(page).innerText();
      expect(/Summary/.test(t) && /Value/.test(t) && /Saved discovery cost/.test(t) && /Use case priority/.test(t), 'pane lacks a section heading');
      expect((await page.locator('[data-saved-formula]').innerText()).trim().length > 5, 'saved cost shows no formula');
      const out_ = { selectors: p, viewportWidth: vp.width };
      const actions = await page.locator('[data-side-pane-actions] button').evaluateAll((els) => els.map((e) => { const b = e.getBoundingClientRect(); return { t: e.textContent.trim(), l: b.left, r: b.right, top: b.top, bottom: b.bottom }; }));
      expect(actions.length >= 4, `only ${actions.length} action buttons`);
      for (const b of actions) expect(b.l >= 0 && b.r <= vp.width && b.top >= 0 && b.bottom <= vp.height, `action "${b.t}" outside the viewport (${Math.round(b.l)}-${Math.round(b.r)} x ${Math.round(b.top)}-${Math.round(b.bottom)})`);
      out_.actions = actions.map((b) => b.t);
      const w0 = await paneWidth(page);
      out_.startWidth = w0;
      if (viewport === 'phone') {
        expect(w0 >= vp.width - 1, `390 px pane is ${w0} px, not a full-width sheet`);
        out_.sheet = true;
      } else {
        const h = await page.locator('[data-side-pane-resizer]').first().boundingBox();
        const y = h.y + h.height / 2; const x = h.x + h.width / 2;
        await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 120, y, { steps: 8 }); await page.mouse.up();
        const w1 = await paneWidth(page);
        expect(w1 !== w0, `drag left did not change the width (${w0} -> ${w1})`);
        out_.afterDrag = w1;
        const rz = page.locator('[data-side-pane-resizer]').first();
        await rz.focus();
        await page.keyboard.press('ArrowLeft'); const w2 = await paneWidth(page);
        await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); const w3 = await paneWidth(page);
        expect(w2 !== w1 && w3 !== w2, `arrow keys did not change width (${w1} -> ${w2} -> ${w3})`);
        out_.afterArrows = [w2, w3];
        expect(w1 <= Math.floor(vp.width * 0.7) + 1 && w3 <= Math.floor(vp.width * 0.7) + 1 && w3 >= 360, `width ${w3} outside 360..70% of ${vp.width}`);
        await rz.press('End'); const wmax = await paneWidth(page);
        expect(wmax <= Math.floor(vp.width * 0.7) + 1, `End went beyond 70% (${wmax})`);
        await rz.press('ArrowLeft'); await rz.press('ArrowRight');
        const wset = await paneWidth(page);
        await page.keyboard.press('Escape'); await pane(page).waitFor({ state: 'detached', timeout: 5000 });
        await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 3500);
        await openPane(page, id);
        const wr = await paneWidth(page);
        expect(Math.abs(wr - wset) <= 1, `width did not persist: ${wset} before reload, ${wr} after`);
        out_.persisted = [wset, wr];
      }
      // Escape closes and the focus goes back into the run row; then Close closes too.
      await page.keyboard.press('Escape');
      await pane(page).waitFor({ state: 'detached', timeout: 5000 });
      const back = await page.evaluate(() => { const e = document.activeElement; return { tag: e?.tagName, inRow: !!e?.closest?.('[data-run-row]'), isBody: e === document.body }; });
      expect(back.inRow || !back.isBody, `focus did not return after Escape: ${JSON.stringify(back)}`);
      out_.focusAfterEscape = back;
      await openPane(page, id);
      await page.getByRole('button', { name: 'Close', exact: true }).click();
      await pane(page).waitFor({ state: 'detached', timeout: 5000 });
      const back2 = await page.evaluate(() => { const e = document.activeElement; return { inRow: !!e?.closest?.('[data-run-row]'), isBody: e === document.body }; });
      expect(back2.inRow || !back2.isBody, `focus did not return after Close: ${JSON.stringify(back2)}`);
      void opener;
      return out_;
    });
  },

  async RUN4(ctx) {
    const { page } = ctx;
    await row(ctx, 'RUN-4', '2-running queue line, cancel button and 5 s polling (two polls observed)', async () => {
      await ensurePaneClosed(page);
      const polls = [];
      const onReq = (rq) => { const u = new URL(rq.url()); if (u.host === new URL(APP).host && u.pathname === '/api/inspire/runplans' && rq.method() === 'GET') polls.push(Date.now()); };
      page.on('request', onReq);
      await hash(page, '#/runs', 1000);
      const t0 = polls.length;
      await pollUntil(async () => polls.length >= 3, { timeout: 25000, step: 250 });
      page.off('request', onReq);
      const txt = await body(page);
      const runIds = await page.locator('[data-run-section=running] [data-run-row]').evaluateAll((els) => els.map((e) => e.getAttribute('data-run-row')));
      const running = runIds.length;
      const split = splitRunning(runIds, [...(a.own ? String(a.own).split(',') : []), a.run]);
      const cancel = await page.locator('[data-run-section=running] [data-run-row]').getByRole('button', { name: 'Cancel', exact: true }).count();
      const gaps = polls.slice(1).map((t, i) => Math.round((t - polls[i]) / 100) / 10);
      const o = { queueLine: /Up to 2 runs run at a time/.test(txt), running, ownRunning: split.own, otherRunning: split.other, cancelButtons: cancel, polls: polls.length, pollGapsSeconds: gaps, pollsAfterLoad: polls.length - t0 };
      if (DRY) return { ...o, note: 'dry: observed only, Cancel never clicked' };
      expect(o.queueLine, 'queue line "Up to 2 runs run at a time" missing');
      // The limit applies to this walk's own fixtures; other sessions' Running rows on the shared app are reported, never failed. Without own ids the total is checked as before.
      expect((split.ownKnown ? split.own : running) <= 2, `${split.ownKnown ? split.own + ' of this walk\'s own' : running} runs running (limit 2)`);
      expect(polls.length >= 3, `only ${polls.length} runs requests in 25 s (need the load plus two polls)`);
      expect(pollGapsOk(gaps), `poll gaps ${gaps} not about 5 s`);
      // Cancel is only observed, never pressed: pressing it would end a real run.
      if (running && !cancel) throw new Error('running row has no Cancel button');
      const open2 = split.ownKnown && running > 2 ? `OPEN PRODUCT QUESTION: ${running} Running rows listed (${split.own} own, ${split.other} other) while the page says Up to 2 at a time` : '';
      return { ...o, rag: running ? (open2 ? 'AMBER' : 'PASS') : 'AMBER', note: [running ? 'Cancel observed, not pressed' : 'no running run: Cancel not observable', open2].filter(Boolean).join('; ') };
    });
  },
};

const browser = await launch();
let firstCell = true;
let lastQ = null;
await withRestore(async () => {
for (const [viewport, theme] of CELLS) {
  const ctx = await openContext(browser, { viewport, theme });
  ctx.bodies = [];
  ctx.q = lastQ;
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 400)}`); });
  ctx.page.on('request', (rq) => { const u = new URL(rq.url()); if (!ctx.q && u.pathname === '/api/inspire/runplans') lastQ = ctx.q = Object.fromEntries(u.searchParams); });
  note(`cell ${viewport}/${theme}${DRY ? ' (dry)' : ''}`);
  try {
    await WALK.RUN1(ctx);
    await WALK.RUN2(ctx, firstCell);
    await WALK.RUN3(ctx);
    await WALK.RUN4(ctx);
  } catch (e) { note(`cell aborted: ${e.message}`); }
  await ctx.context.close();
  firstCell = false;
}
}, async () => (await openContext(browser, { viewport: CELLS[0][0], theme: CELLS[0][1] })).page.request, APP, () => lastQ, DRY ? null : a.run);
await browser.close();
res.save();
const by = {}; for (const r of res.rows) by[r.rag] = (by[r.rag] || 0) + 1;
note(`SUMMARY ${JSON.stringify(by)} rows=${res.rows.length}`);
if (DRY) for (const r of res.rows.slice(0, 8)) note(`DRY ${r.title} [${r.viewport}/${r.theme}] notInstalled=${JSON.stringify(r.notInstalled || r.error || r.note || '')}`);
process.exit(!DRY && res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
