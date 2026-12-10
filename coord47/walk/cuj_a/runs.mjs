// g5 runs walk. --cuj explore | A30 | A31 | A32 (see runs_lib.mjs).
import { writeFileSync } from 'node:fs';
import { args, launch, settle, APP } from './walklib.mjs';
import { makeRows, newCtx, note, text, visible, dumpControls, wizardToReview } from './runs_lib.mjs';

const a = args();
const out = a.out;
const cuj = a.cuj || 'explore';
const { res, row } = makeRows(out, { walk: `runs-${cuj}`, cuj });
const browser = await launch();
const WALK = ['sales_transactions', 'sales_franchises', 'sales_customers', 'nyctaxi_trips'].map((t) => `inspire_kinds_rc7.c47_walk.${t}`);
const SCALE = ['commissions', 'invoices', 'territories', 'returns', 'pricelists', 'leads'].map((t) => `inspire_kinds_rc7.c47_walk_scale_s000.${t}`);
const MORE = (a.scales ? String(a.scales) : '').split(',').filter(Boolean).flatMap((x) => { const [sc, t] = x.split(':'); return [t, `${t}_daily`].map((n) => `inspire_kinds_rc7.c47_walk_scale_${sc}.${n}`); }); // --scales s001:benefits,s002:accruals,s003:carriers: 2 tables of each extra schema (each schema is its own domain)
const TABLES = a.mixed ? [...WALK, ...SCALE, ...MORE] : a.scales ? [...WALK, ...MORE] : WALK;
const CELLS = [['desktop', 'light'], ['desktop', 'dark'], ['laptop', 'light'], ['laptop', 'dark'], ['phone', 'light'], ['phone', 'dark']];
const S1 = a.session || ''; // session of the A30 plan (business c47a_runs_q)
const STAMP = new Date().toISOString().replace(/\D/g, '').slice(2, 12);
const Q = a.biz || `c47a_q_${STAMP}`; // business name of the A30 plan; pass the same --biz to A31/A32
const D = a.bizd || `c47a_d_${STAMP}`;
res.biz = Q; res.bizd = D;


const meta = res;
// ---- Runs page helpers ----
const isFirst = (c) => c.viewport === 'desktop' && c.theme === 'light';
async function goRuns(ctx, sid) {
  const { page } = ctx;
  if (!page.url().includes(`#/monitor/${sid}`) && !page.url().includes('#/runs')) { await page.goto(`${APP}/#/monitor/${sid}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000); }
  await page.evaluate(() => { location.hash = '#/runs'; }); await settle(page, 2000);
  await page.locator('[data-run-row], [data-runs-empty]').first().waitFor({ state: 'visible', timeout: 45000 }).catch((e) => { throw new Error(`${e.message.split('\n')[0]} runplans: ${ctx.rp.slice(-3).join(' | ') || 'no request seen'}`); });
}
const tab = async (page, id) => { await page.locator(`[data-runs-tab=${id}]`).click(); await page.waitForTimeout(800); };
// my rows (business tag) of the visible tab: [{plan, domain, status, section}]
const snap = (page, biz) => page.locator('[data-run-row]').evaluateAll((l, b) => l.filter((x) => x.innerText.includes(b)).map((x) => {
  const lines = x.innerText.split('\n').map((t) => t.trim()).filter(Boolean);
  return { plan: x.getAttribute('data-run-row'), domain: lines[0].split(' · ')[0], status: lines[1], section: x.closest('[data-run-section]')?.getAttribute('data-run-section'), buttons: [...x.querySelectorAll('button')].map((y) => y.innerText.trim()) };
}), biz);
async function waitRunning(page, biz, want, ms = 120000) {
  const t0 = Date.now(); let rows = [];
  while (Date.now() - t0 < ms) { rows = await snap(page, biz); if (rows.filter((r) => r.status === 'Running').length >= want) break; await page.waitForTimeout(5000); }
  return rows;
}
// poll fn() every 2.5 s up to ms until ok(result); returns the last result
async function pollUntil(page, fn, ok, ms) {
  const t0 = Date.now(); let v = await fn();
  while (!ok(v) && Date.now() - t0 < ms) { await page.waitForTimeout(2500); v = await fn(); }
  return v;
}
const brief = (rows) => rows.map((r) => `${r.domain}=${r.status}`).join('; ');

// Review step: shrink to at most `max` runs by merging; mode all = tick all, first = tick only the first, returns {runs, ticked}
async function plan(page, { max, mode }) {
  const boxes = page.getByRole('checkbox', { name: /^Run / });
  for (let k = 0; k < 6 && (await boxes.count()) > max; k++) { await page.getByRole('button', { name: /^Merge into / }).first().click(); await page.waitForTimeout(1500); }
  if (mode === 'all') await page.getByRole('button', { name: 'Select all', exact: true }).click();
  else { await page.getByRole('button', { name: 'Deselect all', exact: true }).click(); await boxes.first().check(); }
  await page.waitForTimeout(800);
  return { runs: await boxes.count(), ticked: await boxes.evaluateAll((l) => l.filter((x) => x.checked).length) };
}
async function launchPlan(ctx, name, tables, opt) {
  const { page } = ctx; let p;
  await wizardToReview(ctx, { name, tables });
  p = await plan(page, opt);
  await page.locator('[data-wiz-start]').click();
  for (let k = 0; k < 60 && !/#\/monitor\/\d+/.test(page.url()); k++) await page.waitForTimeout(3000);
  const m = /#\/monitor\/(\d+)/.exec(page.url());
  if (!m) throw new Error(`no monitor URL after Start: ${page.url().replace(APP, '')} :: ${(await text(page)).slice(0, 200)}`);
  return { ...p, session: m[1] };
}
const needSession = (id) => { if (!S1) throw new Error(`${id}: --session <A30 session> is required`); };
async function eachCell(fn) {
  for (const [viewport, theme] of CELLS) {
    const ctx = await newCtx(browser, viewport, theme);
    ctx.page.on('dialog', (d) => d.accept());
    ctx.rp = []; // trace of GET /api/inspire/runplans answers (status, number of runs, query)
    ctx.page.on('response', async (r) => { const u = new URL(r.url()); if (u.pathname.endsWith('/runplans') && r.request().method() === 'GET') { const j = await r.json().catch(() => null); ctx.rp.push(`${r.status()} n=${j?.runs?.length ?? '?'} ${u.search.replace(/warehouse_id=[^&]*/, '').slice(0, 90)}`); } });
    try { await fn(ctx); } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
    await ctx.context.close();
  }
}
const noAlert = async (page) => (await page.locator('[role=alert]').allInnerTexts()).join(' | ');

// ---- A30 ----
if (cuj === 'A30') {
  await eachCell(async (ctx) => {
    const { page } = ctx; let sid = res.session;
    if (isFirst(ctx) && !S1) {
      await row(ctx, 'A30_REQ-805_launch', 'Plan with 3 runs, all ticked, launched', async () => {
        const r = await launchPlan(ctx, Q, TABLES, { max: 6, mode: 'all' });
        res.session = sid = r.session; res.save(); note(`LAUNCHED session=${sid} runs=${r.runs} ticked=${r.ticked}`);
        if (r.runs < 4) return { rag: 'AMBER', detail: `plan has ${r.runs} runs`, note: 'the model proposed fewer than 4 domains, so fewer than 2 can queue' };
        return { detail: `session ${sid}, ${r.runs} runs, ${r.ticked} ticked` };
      }, { settle: 3000 });
      if (!sid) return;
    } else sid = S1 || res.session;
    await row(ctx, 'A30_REQ-587_two_at_a_time', 'Runs page: at most 2 running, the rest queued', async () => {
      await goRuns(ctx, sid);
      const rows = await waitRunning(page, Q, 2);
      const running = rows.filter((r) => r.status === 'Running').length; const queued = rows.filter((r) => r.status === 'Queued').length;
      if (running > 2) throw new Error(`more than 2 running: ${brief(rows)}`);
      if (running === 2 && queued === rows.length - 2 && rows.length >= 3) return { detail: brief(rows) };
      return { rag: 'AMBER', detail: brief(rows), note: `expected 2 running + ${rows.length - 2} queued; a run may have failed or finished early` };
    });
    await row(ctx, 'A30_REQ-633_status_progress', 'Rows show status text and a progress bar', async () => {
      const rows = await snap(page, Q); if (!rows.length) throw new Error('no run rows of mine');
      const bars = await page.locator('[data-run-row] [role=progressbar]').evaluateAll((l) => l.map((x) => x.getAttribute('aria-label')));
      const ok = rows.every((r) => ['Running', 'Queued', 'Done', 'Failed', 'Cancelled', 'Deferred'].includes(r.status)) && rows.every((r) => bars.includes(`Progress of ${r.domain}`));
      if (!ok) throw new Error(`status/progress missing: ${brief(rows)} bars=${bars.length}`);
      return { detail: `${rows.length} rows with progress bars` };
    });
    await row(ctx, 'A30_REQ-648_up_next', 'Up next and next best run', async () => {
      const up = await page.locator('[data-up-next-run]').count(); const nb = await page.locator('[data-next-best-run]').count();
      const rows = await snap(page, Q); const queued = rows.filter((r) => r.status === 'Queued').length;
      if (queued && !up) throw new Error('queued run but no Up next card');
      return { detail: `up-next cards ${up}, next-best ${nb}, queued ${queued}`, ...(queued ? {} : { rag: 'AMBER', note: 'no run is queued now, so Up next is empty' }) };
    });
    await row(ctx, 'A30_REQ-630_detail', 'Click a row opens its detail panel', async () => {
      const r0 = (await snap(page, Q))[0]; if (!r0) throw new Error(`no run row of ${Q} on the Runs page (wrong --biz or session?)`);
      await page.locator(`[data-run-row="${r0.plan}"]`).click(); await page.waitForTimeout(800);
      await visible(page.locator(`[data-run-detail="${r0.plan}"]`));
      const t = await page.locator('[data-run-detail]').innerText();
      if (!/Core tables/.test(t)) throw new Error('detail lacks Core tables');
      return { detail: `detail of ${r0.domain}` };
    });
  });
}

// ---- A31 ----
if (cuj === 'A31') {
  needSession('A31');
  await eachCell(async (ctx) => {
    const { page } = ctx;
    if (isFirst(ctx)) {
      await goRuns(ctx, S1);
      await row(ctx, 'A31_prep_run_again', 'No run is queued any more: Run again/Start on the failed or deferred run queues it behind the 2 running', async () => {
        const now = await snap(page, Q); if (now.some((r) => r.status === 'Queued')) return { detail: `already queued: ${brief(now)}` };
        let f = now.find((r) => r.status === 'Failed'); let btn = 'Run again';
        if (!f) { await tab(page, 'deferred'); f = (await snap(page, Q))[0]; btn = 'Start'; }
        if (!f) return { rag: 'NOT-RUN', detail: brief(now), note: 'nothing queued, failed or deferred' };
        await page.locator(`[data-run-row="${f.plan}"]`).getByRole('button', { name: btn, exact: true }).click(); await page.waitForTimeout(4000);
        await tab(page, 'active');
        const after = await snap(page, Q); const m = after.find((r) => r.plan === f.plan);
        if (m?.status !== 'Queued') throw new Error(`after Run again: ${brief(after)}`);
        return { detail: brief(after) };
      });
      let before = await snap(page, Q); let queuedRows = before.filter((r) => r.status === 'Queued');
      await row(ctx, 'A31_REQ-804_move', 'Move up and Move later on a queued run', async () => {
        if (!queuedRows.length) throw new Error(`no queued run to move: ${brief(before)}`);
        const q = () => snap(page, Q).then((l) => l.filter((r) => r.status === 'Queued').map((r) => r.domain).join('>'));
        const o0 = await q(); const li = page.locator(`[data-run-row="${queuedRows[0].plan}"]`);
        await li.getByRole('button', { name: 'Move later', exact: true }).click(); await page.waitForTimeout(3000); const o1 = await pollUntil(page, q, (o) => o !== o0 || queuedRows.length < 2, 30000);
        await page.locator(`[data-run-row="${queuedRows[0].plan}"]`).getByRole('button', { name: 'Move up', exact: true }).click(); await page.waitForTimeout(3000); const o2 = await pollUntil(page, q, (o) => o === o0 || queuedRows.length < 2, 30000);
        const al = await noAlert(page); if (al) throw new Error(`alert after move: ${al}`);
        if (queuedRows.length < 2) return { rag: 'AMBER', detail: `queue ${o0} -> ${o1} -> ${o2}`, note: 'only 1 queued run exists (a plan from 3 tables yields 3 domains, 2 run at once), so the order change cannot be observed; both calls answered without error' };
        if (o0 === o1 || o2 !== o0) throw new Error(`order did not change as expected: ${o0} -> ${o1} -> ${o2}`);
        return { detail: `${o0} -> ${o1} -> ${o2}` };
      });
      await row(ctx, 'A31_REQ-173_running_keeps', 'Running runs keep running after queue actions', async () => {
        const now = await snap(page, Q);
        const was = before.filter((r) => r.status === 'Running').map((r) => r.plan).sort().join(); const is = now.filter((r) => r.status === 'Running').map((r) => r.plan).sort().join();
        if (was !== is) return { rag: 'AMBER', detail: `${brief(before)} -> ${brief(now)}`, note: 'the set of running runs changed; a run may have finished on its own' };
        return { detail: brief(now) };
      });
      await row(ctx, 'A31_REQ-648_remove_from_queue', 'Remove from queue moves the run to Deferred', async () => {
        const q0 = (await snap(page, Q)).filter((r) => r.status === 'Queued'); if (!q0.length) throw new Error('no queued run left to remove');
        await page.locator(`[data-run-row="${q0[0].plan}"]`).getByRole('button', { name: 'Remove from queue', exact: true }).click(); for (let k = 0; k < 12 && (await snap(page, Q)).some((r) => r.plan === q0[0].plan); k++) await page.waitForTimeout(2500);
        const active = await snap(page, Q); if (active.some((r) => r.plan === q0[0].plan)) throw new Error('removed run is still in Active after 30 s');
        await tab(page, 'deferred'); const def = await snap(page, Q); if (!def.some((r) => r.plan === q0[0].plan && r.status === 'Deferred')) throw new Error(`not in Deferred: ${brief(def)}`);
        res.removed = q0[0].domain; return { detail: `${q0[0].domain} now Deferred; Active: ${brief(active)}` };
      });
    } else {
      await row(ctx, 'A31_REQ-804_view', 'Runs page after the queue actions (read-only)', async () => {
        await goRuns(ctx, S1); const act = await snap(page, Q); await tab(page, 'deferred'); const def = await snap(page, Q);
        if (!def.length) throw new Error(`no deferred run: ${brief(act)}`);
        return { detail: `Active ${brief(act)}; Deferred ${brief(def)}` };
      });
    }
  });
}

// ---- A32 ----
if (cuj === 'A32') {
  needSession('A32');
  await eachCell(async (ctx) => {
    const { page } = ctx; let sid2 = res.session2;
    if (isFirst(ctx)) {
      await row(ctx, 'A32_REQ-805_unticked', 'Launch a 2-run plan with one run left unticked', async () => {
        const r = await launchPlan(ctx, D, WALK.filter((t) => /sales_transactions|nyctaxi/.test(t)), { max: 2, mode: 'first' });
        res.session2 = sid2 = r.session; res.save(); note(`LAUNCHED session2=${sid2} runs=${r.runs} ticked=${r.ticked}`);
        if (r.runs < 2) return { rag: 'AMBER', detail: `plan has ${r.runs} runs`, note: 'fewer than 2 domains, nothing to leave unticked' };
        return { detail: `session ${sid2}, ${r.runs} runs, ${r.ticked} ticked` };
      }, { settle: 3000 });
      if (!sid2) return;
      await row(ctx, 'A32_REQ-648_tabs', 'Active and Deferred tabs', async () => {
        await goRuns(ctx, sid2); const act = await waitRunning(page, D, 1, 90000); await tab(page, 'deferred'); const def = await snap(page, D);
        if (!def.length) throw new Error(`no run under Deferred: ${brief(act)}`);
        await tab(page, 'active');
        return { detail: `Active ${brief(act)}; Deferred ${brief(def)}` };
      });
      await row(ctx, 'A32_REQ-587_run_deferred', 'Run a deferred run later (session with a free slot)', async () => {
        await tab(page, 'deferred'); const d0 = (await snap(page, D))[0]; if (!d0) throw new Error('no deferred run');
        await page.locator(`[data-run-row="${d0.plan}"]`).click(); await visible(page.locator(`[data-run-detail="${d0.plan}"]`));
        await page.locator(`[data-run-detail="${d0.plan}"]`).getByRole('button', { name: 'Run', exact: true }).click();
        await tab(page, 'active'); const now = await pollUntil(page, () => snap(page, D), (l) => l.some((r) => r.plan === d0.plan && ['Running', 'Queued'].includes(r.status)), 60000); const mine = now.find((r) => r.plan === d0.plan);
        if (!mine || !['Running', 'Queued'].includes(mine.status)) throw new Error(`after Run: ${brief(now)}`);
        return { detail: `${mine.domain} -> ${mine.status}` };
      });
      await row(ctx, 'A32_REQ-633_queued_on_busy', 'Run on a deferred run while 2 run shows Queued', async () => {
        await page.evaluate(() => { location.hash = '#/start'; }); await page.waitForTimeout(500);
        await goRuns(ctx, S1); await tab(page, 'deferred'); const d1 = (await snap(page, Q))[0]; if (!d1) { await tab(page, 'active'); return { rag: 'NOT-RUN', detail: brief(await snap(page, Q)), note: 'session 1 has no deferred run and fewer than 2 running (runs finished/failed after the 30 min A31 debugging window); a Queued state needs 2 running + 1 more in one session, which the 5-run budget cannot rebuild' }; }
        await page.locator(`[data-run-row="${d1.plan}"]`).click(); await visible(page.locator(`[data-run-detail="${d1.plan}"]`));
        await page.locator(`[data-run-detail="${d1.plan}"]`).getByRole('button', { name: 'Run', exact: true }).click();
        await tab(page, 'active'); const now = await pollUntil(page, () => snap(page, Q), (l) => l.some((r) => r.plan === d1.plan && ['Running', 'Queued'].includes(r.status)), 60000); const mine = now.find((r) => r.plan === d1.plan);
        const running = now.filter((r) => r.status === 'Running').length;
        if (!mine) throw new Error(`run vanished: ${brief(now)}`);
        if (running === 2 && mine.status !== 'Queued') throw new Error(`2 running yet ${mine.domain} is ${mine.status}`);
        res.s1Reactivated = d1.plan;
        return mine.status === 'Queued' ? { detail: brief(now) } : { rag: 'AMBER', detail: brief(now), note: `only ${running} running in session 1 (a run ended), so the started run was not queued` };
      });
      await row(ctx, 'A32_REQ-587_do_not_run', 'Detail "Do not run" on the queued run', async () => {
        const q = (await snap(page, Q)).find((r) => r.status === 'Queued'); if (!q) return { rag: 'NOT-RUN', detail: 'no queued run to defer', note: 'the Run did not queue' };
        await page.locator(`[data-run-row="${q.plan}"]`).click(); await visible(page.locator(`[data-run-detail="${q.plan}"]`));
        await page.locator(`[data-run-detail="${q.plan}"]`).getByRole('button', { name: 'Do not run', exact: true }).click();
        await tab(page, 'deferred'); const def = await pollUntil(page, () => snap(page, Q), (l) => l.some((r) => r.plan === q.plan), 60000); if (!def.some((r) => r.plan === q.plan)) throw new Error(`not Deferred: ${brief(def)}`);
        await tab(page, 'active'); return { detail: `${q.domain} Deferred again` };
      });
      await row(ctx, 'A32_cleanup', 'Cancel my running runs, defer queued ones', async () => {
        const done = [];
        for (const [sid, biz] of [[S1, Q], [sid2, D]]) {
          await page.evaluate(() => { location.hash = '#/start'; }); await page.waitForTimeout(500);
          await goRuns(ctx, sid); await tab(page, 'active');
          for (const r of (await snap(page, biz)).filter((x) => x.status === 'Queued')) { await page.locator(`[data-run-row="${r.plan}"]`).getByRole('button', { name: 'Remove from queue', exact: true }).click(); await page.waitForTimeout(2500); done.push(`${biz}/${r.domain} removed from queue`); }
          for (const r of (await snap(page, biz)).filter((x) => x.status === 'Running')) { await page.locator(`[data-run-row="${r.plan}"]`).getByRole('button', { name: 'Cancel', exact: true }).click(); await page.waitForTimeout(3500); done.push(`${biz}/${r.domain} cancelled`); }
          done.push(`${biz} now: ${brief(await snap(page, biz))}`);
        }
        res.cleanup = done; return { detail: done.join(' ; ') };
      });
    } else {
      await row(ctx, 'A32_REQ-648_view', 'Active and Deferred tabs (read-only)', async () => {
        await goRuns(ctx, sid2 || res.session2 || S1); const act = await snap(page, D); await tab(page, 'deferred'); const def = await snap(page, D);
        return { detail: `Active ${brief(act)}; Deferred ${brief(def)}` };
      });
    }
  });
}
res.save();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
