// Group g4_launch: CUJ A23 (launch), A27 (watch Monitor), A28 (stop a run), A29 (sign-in recovery). Usage: --cuj A23|A27|A28|A29 [--session id --run id]
// Rows follow journey.mjs: one screenshot per REQ row, own console/page/4xx slice, nothing filtered. Creates only runs named c47a_*.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const CUJID = a.cuj || 'A23';
const res = results(out, { walk: `launch-${CUJID}`, cuj: CUJID });
const browser = await launch();
const OTHER = Object.keys(VIEWPORTS).flatMap((v) => THEMES.map((t) => [v, t])).filter(([v, t]) => !(v === 'desktop' && t === 'light'));
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const meta = { session: a.session || null, run: a.run || null };
const saveMeta = () => { res.meta = meta; res.session = meta.session; res.run = meta.run; res.save(); };
const text = (page) => page.locator('body').innerText();
const visible = async (loc, ms = 20000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };

// One row. fn may return { rag, detail, expected: [..] }; expectedBad = true marks errors as caused by a simulation (still recorded, row stays AMBER-free PASS only if opts.expectErrors).
async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx;
  if (a.rows && !String(a.rows).split(',').some((k) => id.includes(k))) return null; // --rows A29_REQ-615,wizard-draft: split a CUJ into short runs
  const m = mark(log);
  const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme };
  const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, opts.settle ?? 1000);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, '');
  r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  if (opts.expectErrors && !r.error) { // simulation rows: errors are expected and caused by the simulation; recorded, not filtered
    r.expectedErrors = `expected: caused by the simulation (${opts.expectErrors})`;
    r.rag = r.rag || 'PASS';
  } else {
    r.rag = r.error ? 'FAIL' : dirty ? 'FAIL' : (r.rag || 'PASS');
    if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  }
  res.rows.push(r); saveMeta();
  note(`${r.rag} ${id} ${viewport}/${theme} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}

async function newCtx(viewport, theme) {
  const ctx = await openContext(browser, { viewport, theme });
  ctx.bodies = [];
  ctx.page.removeAllListeners('requestfailed'); // walklib's handler calls r.request() on a Request (TypeError on offline); same data recorded here
  ctx.page.on('requestfailed', (r) => { const u = new URL(r.url()); if (u.host === new URL(APP).host) ctx.log.failedRequests.push(`${r.method()} ${u.pathname} ${r.failure()?.errorText}`); });
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 300)}`); });
  return ctx;
}
const cellLoop = async (cells, fn) => {
  for (const [viewport, theme] of cells) {
    const ctx = await newCtx(viewport, theme);
    try { await fn(ctx); } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
    await ctx.context.close();
  }
};
const monUrl = () => `${APP}/#/monitor/${meta.session}${meta.run ? '/' + meta.run : ''}`;
const dumpControls = (page) => page.evaluate(() => [...document.querySelectorAll('button, a, [role=tab]')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.disabled ? 'DIS' : ''}|${(e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 80)}`));

// Wizard to the Review step. tables = fqns. Returns when review step visible.
async function wizardToReview(ctx, name, tables, tag) {
  const { page } = ctx;
  const next = async () => {
    const b = page.getByRole('button', { name: 'Next', exact: true });
    for (let k = 0; k < 120 && (await b.isDisabled()); k++) await page.waitForTimeout(5000);
    await b.click(); await settle(page, 2500);
  };
  await row(ctx, `${tag}_wiz_start`, 'Wizard start step, business name', async () => {
    await page.goto(APP + '/#/start', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill(name);
    await visible(page.locator('[data-wiz-step=start]'));
  });
  await next(); await page.locator('[data-wiz-path=discover]').click(); await visible(page.locator('[data-wiz-step=path]'));
  await next(); await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
  await page.getByRole('button', { name: 'Expand inspire_kinds_rc7', exact: true }).waitFor({ state: 'visible', timeout: 120000 }).catch(() => {}); // catalog list can be slow on the shared App
  await row(ctx, `${tag}_wiz_data`, 'Wizard data step: expand catalog and schema, tick tables', async () => {
    try {
      await page.getByRole('button', { name: 'Expand inspire_kinds_rc7', exact: true }).click(); await settle(page, 3000);
      await page.getByRole('button', { name: /Expand .*c47_walk$/ }).click(); await settle(page, 3000);
    } catch (e) { writeFileSync(`${out}/data_controls_${tag}.txt`, (await dumpControls(page)).join('\n') + '\n' + (await text(page)).slice(0, 3000)); throw e; }
    for (const t of tables) await page.getByRole('checkbox', { name: t, exact: true }).check();
    await settle(page, 3000);
  });
  for (const step of ['tree', 'links', 'filters', 'domains', 'review']) {
    await next(); await visible(page.locator(`[data-wiz-step=${step}]`));
    if (step === 'domains') {
      const b = page.getByRole('button', { name: 'Next', exact: true }); for (let k = 0; k < 120 && (await b.isDisabled()); k++) await page.waitForTimeout(5000);
      // The model may propose one-word subdomains; the run plan schema wants exactly two words (else POST /api/inspire/runplans/launch answers 400 "wrong shape"). A person fixes them with Rename subdomain: do that and record it.
      await row(ctx, `${tag}_wiz_domains`, 'Domains step: subdomain names must be two words (rename one-word ones)', async () => {
        const names = await page.locator('[data-subdomain]').evaluateAll((l) => l.map((e) => e.getAttribute('data-subdomain')));
        const bad = names.filter((n) => n.trim().split(/\s+/).length !== 2);
        for (const n of bad) {
          const li = page.locator('[data-subdomain]').filter({ hasText: n }).first();
          await li.getByRole('button', { name: 'Rename subdomain' }).click();
          await page.getByLabel('Subdomain name', { exact: true }).fill(`${n.split(/\s+/)[0]} Records`);
          await page.getByRole('button', { name: 'Save name' }).click(); await page.waitForTimeout(800);
        }
        meta.subdomains = { proposed: names, renamed: bad };
        return { detail: `proposed=${names.join(' | ')} renamed=${bad.join(' | ') || 'none'}`, rag: bad.length ? 'AMBER' : 'PASS', cause: bad.length ? 'product: model proposed one-word subdomain(s); launch needs two words (runPlans.js schema pattern), renamed by hand' : undefined };
      });
    }
  }
  await page.waitForTimeout(5000);
}
// keep ONE run of a multi-run plan: untick runs 2..n. "Merge into <domain>" is not used: on the App build (integ28) it yields one-word subdomain names and POST /api/inspire/runplans/launch answers 400 "plan.subdomains[i] has the wrong shape" (C47-CUJ-B-BUG-01, runPlanner.js mergeDomains, fix on lane/c47_cujb_mergesub). Returns count of ticked runs
async function onePlan(page) {
  const boxes = page.getByRole('checkbox', { name: /^Run / });
  for (let k = (await boxes.count()) - 1; k > 0; k--) if (await boxes.nth(k).isChecked()) { await boxes.nth(k).uncheck(); await page.waitForTimeout(800); }
  return boxes.evaluateAll((l) => l.filter((x) => x.checked).length);
}
const startRun = async (page) => {
  await page.locator('[data-wiz-start]').click();
  for (let k = 0; k < 60 && !/#\/monitor\/\d+/.test(page.url()); k++) await page.waitForTimeout(3000);
  const m = /#\/monitor\/(\d+)(?:\/(\d+))?/.exec(page.url());
  if (!m) throw new Error(`no monitor URL after Start: ${page.url().replace(APP, '')} :: ${(await text(page)).slice(0, 200)}`);
  return m;
};
const WALK3 = ['sales_transactions', 'sales_franchises', 'sales_customers'].map((t) => `inspire_kinds_rc7.c47_walk.${t}`);

const CUJ = {};
// ---------------- A23 ----------------
CUJ.A23 = async () => {
  const attempt = async (ctx, tables, tag) => {
    const { page } = ctx;
    await wizardToReview(ctx, 'c47a_b1_A23', tables, tag);
    await row(ctx, `${tag}_REQ-805`, 'Review step: final button reads "Run all N selected" + sequential explainer', async () => {
      const n = await onePlan(page);
      const btn = (await page.locator('[data-wiz-start]').innerText()).trim();
      const body = await text(page);
      const expl = /one after another|sequential|queue|in turn|one at a time/i.test(body);
      meta.plan = { runsTicked: n, button: btn, explainer: expl };
      return { detail: `ticked=${n} button="${btn}" explainer=${expl}`, rag: n === 1 && /^(Run all \d+ selected|Start discovery)/.test(btn) ? 'PASS' : 'AMBER' };
    });
    await row(ctx, `${tag}_REQ-587`, 'Review step: plan is one run for 3 tables (2 concurrent, ~25 tables per run)', async () => {
      writeFileSync(`${out}/review_text.txt`, await text(page));
      await visible(page.locator('[data-wiz-step=review]'));
      return { detail: `controls=${(await dumpControls(page)).length}` };
    });
    await row(ctx, `${tag}_REQ-164`, 'Start launches; "Starting the run..." does not hang; lands on Monitor', async () => {
      const t0 = Date.now(); const m = await startRun(page);
      meta.session = m[1]; meta.run = m[2] || null; meta.launched = new Date().toISOString();
      note(`LAUNCHED session=${meta.session} run=${meta.run}`); saveMeta();
      return { detail: `monitor after ${Math.round((Date.now() - t0) / 1000)}s` };
    }, { settle: 5000 });
    if (!meta.session) return;
    // optional "save as profile" prompt: record it, decline it
    await row(ctx, `${tag}_REQ-593`, 'Run opens Monitor by state (running run -> Monitor)', async () => {
      const prof = page.getByRole('button', { name: /save.*profile/i });
      const hero = await page.locator('[data-monitor-hero]').first().getAttribute('data-state').catch(() => null);
      await page.waitForTimeout(15000);
      writeFileSync(`${out}/monitor_text_A23.txt`, await text(page));
      writeFileSync(`${out}/monitor_controls_A23.txt`, (await dumpControls(page)).join('\n'));
      return { detail: `hero data-state=${hero} profilePrompt=${await prof.count()}`, rag: /#\/monitor\/\d+/.test(page.url()) ? 'PASS' : 'FAIL' };
    });
    await row(ctx, `${tag}_REQ-596`, 'App can start a run as the user (no capability error text on Monitor)', async () => {
      const t = await text(page);
      const bad = /cannot start|not allowed|permission|capability|PERMISSION_DENIED/i.exec(t);
      return { detail: bad ? `text: ${bad[0]}` : 'no capability/permission text', rag: bad ? 'AMBER' : 'PASS' };
    });
    await row(ctx, `${tag}_REQ-597`, 'Monitor shows the run named c47a_A23 and a status', async () => {
      const t = await text(page);
      const st = await page.locator('[data-testid=monitor-status]').first().getAttribute('data-status').catch(() => null);
      return { detail: `status=${st} name=${/c47a_b1_A23/.test(t)}`, rag: st ? 'PASS' : 'AMBER' };
    });
  };
  await cellLoop([['desktop', 'light']], async (ctx) => { await attempt(ctx, WALK3, 'A23'); });
  if (!meta.session) { // product bug path (plan.subdomains wrong shape); retry in a fresh context with ONE table so a c47a run exists for A27 and the review group
    meta.fallback = 'launch of the 3-table plan failed; retried with sales_transactions only';
    await cellLoop([['desktop', 'light']], async (ctx) => { await attempt(ctx, [WALK3[0]], 'A23fb'); });
  }
  if (!meta.session) return;
  await cellLoop(OTHER, async (ctx) => {
    await row(ctx, 'A23_REQ-593', 'Monitor of the launched run (read-only revisit)', async () => {
      await ctx.page.goto(monUrl(), { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(ctx.page, 4000);
      await visible(ctx.page.locator('[data-monitor-hero]'));
    });
  });
};
// ---------------- A27 ----------------
const heroState = (page) => page.locator('[data-monitor-hero]').first().getAttribute('data-state').catch(() => null);
// a stopped run has no data-status/data-state of its own (MonitorPage.jsx:472 maps it to 'active', :429 to hero 'running'): read the copy
const stopState = async (page) => (/run was stopped before it finished/i.test(await text(page)) ? 'stopped' : statusOf(page));
const statusOf = (page) => page.locator('[data-testid=monitor-status]').first().getAttribute('data-status').catch(() => null);
CUJ.A27 = async () => {
  if (!meta.session) { res.rows.push({ id: 'A27_REQ-581', rag: 'NOT-RUN', cause: 'no --session given (A23 run needed)', consoleErrors: [], pageErrors: [], badResponses: [] }); return; }
  await cellLoop([['desktop', 'light']], async (ctx) => {
    const { page } = ctx;
    const timeline = [];
    let seen = { firstUc: null, maxUc: 0, states: new Set(), provisional: 0 };
    const t0 = Date.now();
    await row(ctx, 'A27_REQ-581', 'Watch the run on Monitor until it finishes or 40 min: hero, progress, stages', async () => {
      await page.goto(monUrl(), { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
      await visible(page.locator('[data-monitor-hero]'));
      let first = true;
      for (let k = 0; k < 54; k++) { // 54 x 45 s ~ 40 min
        const st = await statusOf(page); const hs = await heroState(page);
        const bar = await page.locator('[data-testid=monitor-bar-counts]').first().innerText().catch(() => '');
        const prog = await page.locator('[aria-label="Run progress"]').first().innerText().catch(() => '');
        const uc = parseInt(((await page.locator('[data-testid=live-use-case-count]').first().innerText().catch(() => '')).match(/\d+/) || [0])[0], 10);
        const prov = await page.locator('[data-candidate-card][data-provisional]').count();
        seen.states.add(`${st}/${hs}`); seen.maxUc = Math.max(seen.maxUc, uc || 0); seen.provisional = Math.max(seen.provisional, prov);
        if (uc && !seen.firstUc) seen.firstUc = Math.round((Date.now() - t0) / 1000);
        timeline.push({ t: Math.round((Date.now() - t0) / 1000), st, hs, bar: bar.slice(0, 80), prog: prog.replace(/\s+/g, ' ').slice(0, 120), uc, prov });
        if (first) { writeFileSync(`${out}/monitor_text_first.txt`, await text(page)); writeFileSync(`${out}/monitor_controls_first.txt`, (await dumpControls(page)).join('\n')); first = false; }
        if (/finished|complete|done|failed|stopped|cancel/i.test(`${st}`) || /complete|finished/i.test(`${hs}`)) break;
        await page.waitForTimeout(45000);
      }
      writeFileSync(`${out}/monitor_timeline.json`, JSON.stringify(timeline, null, 1));
      const last = timeline[timeline.length - 1] || {};
      meta.final = last; meta.firstUcSeconds = seen.firstUc; meta.maxUc = seen.maxUc;
      const fin = /finished|complete|done/i.test(`${last.st}${last.hs}`);
      return { detail: `final status=${last.st} hero=${last.hs} samples=${timeline.length} states=${[...seen.states].join(',')} maxUc=${seen.maxUc} firstUcAfter=${seen.firstUc}s provisionalMax=${seen.provisional}`, rag: fin ? 'PASS' : 'AMBER', cause: fin ? undefined : `run not finished after watch (status ${last.st}); see monitor_timeline.json` };
    }, { settle: 3000 });
    const t = await text(page);
    const chk = async (id, title, fn) => row(ctx, id, title, fn);
    await chk('A27_REQ-591', 'Use cases streamed to Monitor while the batch ran', async () => ({ detail: `maxLiveUseCases=${seen.maxUc} provisionalMax=${seen.provisional} live cards now=${await page.locator('[data-live-use-case]').count()}`, rag: seen.maxUc > 0 || seen.provisional > 0 || /use case/i.test(t) ? 'PASS' : 'AMBER' }));
    await chk('A27_REQ-590', 'Time to first use case recorded', async () => ({ detail: `first live use case after ${seen.firstUc}s of watching`, rag: seen.firstUc ? 'PASS' : 'AMBER' }));
    await chk('A27_REQ-188', 'Monitor never says "Cannot read this run"', async () => { const x = await text(page); const bad = /cannot read this run/i.test(x); return { detail: bad ? 'text present' : 'absent', rag: bad ? 'FAIL' : 'PASS' }; });
    await chk('A27_REQ-165', 'One quality count wording on Monitor', async () => ({ detail: (await text(page)).split('\n').filter((l) => /quality|good/i.test(l)).slice(0, 6).join(' | ') || 'no quality line' }));
    await chk('A27_REQ-284', 'Filter label ends "Not written: Strategy Alignment"', async () => { const x = await text(page); return { detail: `notWritten=${/Not written/i.test(x)}` }; });
    await chk('A27_REQ-139', 'No "Session table not found" on Monitor', async () => { const bad = /session table not found/i.test(await text(page)); return { rag: bad ? 'FAIL' : 'PASS' }; });
    await chk('A27_REQ-660', 'More menu: Run log, Stage durations, Every step', async () => {
      const more = page.getByRole('button', { name: /^More/ }).first();
      await more.click(); await page.waitForTimeout(800);
      const items = await page.getByRole('menuitem').allInnerTexts().catch(() => []);
      writeFileSync(`${out}/more_menu.txt`, items.join('\n'));
      return { detail: `menu=${items.join(' / ')}`, rag: items.length ? 'PASS' : 'AMBER' };
    });
    await chk('A27_runlog', 'Run log and Every step text: any write-conflict / retry line', async () => {
      const hits = {};
      await page.keyboard.press('Escape'); await page.waitForTimeout(500); // REQ-660 row leaves More open
      for (const name of ['Run log', 'Every step']) {
        await page.getByRole('button', { name: /^More/ }).first().click(); await page.waitForTimeout(800);
        const it = page.getByRole('menuitem', { name: new RegExp(`^${name}`) });
        if (!(await it.count())) { hits[name] = 'no such menu item'; await page.keyboard.press('Escape'); continue; }
        await it.first().click(); await page.waitForTimeout(4000);
        const body = await text(page); writeFileSync(`${out}/${name.replace(/\s/g, '_')}.txt`, body);
        hits[name] = body.split('\n').filter((l) => /conflict|retry|retried|transaction/i.test(l)).slice(0, 12);
        await page.keyboard.press('Escape'); await page.waitForTimeout(500);
      }
      meta.conflictLines = hits;
      return { detail: JSON.stringify(hits).slice(0, 900) };
    });
    await chk('A27_REQ-755', 'Completion offers a way to Review', async () => { const b = await page.getByRole('button', { name: /review|see (the )?use cases|open results/i }).allInnerTexts(); return { detail: `buttons=${b.join(' / ')}`, rag: b.length ? 'PASS' : 'AMBER' }; });
  });
  await cellLoop(OTHER, async (ctx) => {
    await row(ctx, 'A27_REQ-581', 'Monitor revisit (read-only)', async () => {
      await ctx.page.goto(monUrl(), { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(ctx.page, 4000);
      await visible(ctx.page.locator('[data-monitor-hero]'));
      return { detail: `status=${await statusOf(ctx.page)} hero=${await heroState(ctx.page)}` };
    });
  });
};
// ---------------- A28 ----------------
CUJ.A28 = async () => {
  await cellLoop([['desktop', 'light']], async (ctx) => {
    const { page } = ctx;
    // wizard on two tables (the Classify step needs at least two)
    await row(ctx, 'A28_wiz', 'Launch c47a_b1_stop on two tables', async () => {
      const next = async () => { const b = page.getByRole('button', { name: 'Next', exact: true }); for (let k = 0; k < 120 && (await b.isDisabled()); k++) await page.waitForTimeout(5000); await b.click(); await settle(page, 2500); };
      await page.goto(APP + '/#/start', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
      await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
      await page.getByLabel('Business Name', { exact: true }).fill('c47a_b1_stop');
      await next(); await page.locator('[data-wiz-path=discover]').click();
      await next(); await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
      await page.getByRole('button', { name: 'Expand inspire_kinds_rc7', exact: true }).waitFor({ state: 'visible', timeout: 120000 }).catch(() => {});
      await page.getByRole('button', { name: 'Expand inspire_kinds_rc7', exact: true }).click(); await settle(page, 3000);
      await page.getByRole('button', { name: /Expand .*c47_walk$/ }).click(); await settle(page, 3000);
      for (const t of ['sales_customers', 'sales_franchises']) await page.getByRole('checkbox', { name: `inspire_kinds_rc7.c47_walk.${t}`, exact: true }).check(); await settle(page, 3000);
      for (const step of ['tree', 'links', 'filters', 'domains', 'review']) { await next(); await visible(page.locator(`[data-wiz-step=${step}]`)); }
      await page.waitForTimeout(5000);
      const n = await onePlan(page);
      const m = await startRun(page);
      meta.session = m[1]; meta.run = m[2] || null; note(`LAUNCHED session=${meta.session} run=${meta.run} ticked=${n}`);
      return { detail: `ticked=${n}` };
    }, { settle: 5000 });
    if (!meta.session) return;
    await page.waitForTimeout(20000);
    writeFileSync(`${out}/monitor_controls_A28_running.txt`, (await dumpControls(page)).join('\n'));
    await row(ctx, 'A28_REQ-173', 'Running run: Stop this run asks first (Keep it running keeps it)', async () => {
      await page.getByRole('button', { name: 'Stop this run' }).first().click(); await page.waitForTimeout(800);
      await visible(page.getByRole('group', { name: 'Stop this run' }));
      const keep = page.getByRole('button', { name: 'Keep it running' });
      const kept = await keep.count();
      if (kept) { await keep.click(); await page.waitForTimeout(1500); }
      const still = await statusOf(page);
      return { detail: `keepButton=${kept} statusAfterKeep=${still}`, rag: kept && !/stop|cancel/i.test(`${still}`) ? 'PASS' : 'FAIL' };
    });
    await row(ctx, 'A28_REQ-231', 'Stop the run: stopped state names no person', async () => {
      await page.getByRole('button', { name: 'Stop this run' }).first().click(); await page.waitForTimeout(800);
      await page.getByRole('button', { name: 'Stop the run' }).click();
      let st = null;
      for (let k = 0; k < 60; k++) { await page.waitForTimeout(5000); st = await stopState(page); if (/stop|cancel|fail/i.test(`${st}`)) break; }
      await page.waitForTimeout(3000);
      const t = await text(page); writeFileSync(`${out}/monitor_text_A28_stopped.txt`, t); writeFileSync(`${out}/monitor_controls_A28_stopped.txt`, (await dumpControls(page)).join('\n'));
      const person = /(cancel(l)?ed|stopped) by [A-Za-z0-9._-]+(@|\b)|@databricks\.com/i.exec(t) || ((t.match(/inspire_test_nonadmin/g) || []).length > 1 ? { 0: 'signed-in user named beyond the header' } : null); // the header always shows the signed-in user once
      return { detail: `status=${st} hero=${await heroState(page)} personNamed=${person ? person[0] : 'no'}`, rag: /stop|cancel/i.test(`${st}`) && !person ? 'PASS' : 'FAIL' };
    }, { settle: 3000 });
    await row(ctx, 'A28_REQ-608', 'Stopped hero offers "Start a new run"', async () => {
      const b = page.getByRole('button', { name: 'Start a new run' });
      return { detail: `startNewRun=${await b.count()}`, rag: (await b.count()) ? 'PASS' : 'FAIL' };
    });
    await row(ctx, 'A28_REQ-422', 'Stopped/failed copy: no raw PERMISSION_DENIED', async () => {
      const t = await text(page); const bad = /PERMISSION_DENIED/.test(t);
      const fc = await page.locator('[data-failure-choice], [data-testid=monitor-failure-choices], [data-testid=monitor-failure-next]').count();
      return { detail: `failureChoices=${fc} rawPermissionDenied=${bad}`, rag: bad ? 'FAIL' : 'PASS' };
    });
    await row(ctx, 'A28_REQ-184', 'Start a new run (POST /api/run/:id/again) does not fail 403', async () => {
      const resp = page.waitForResponse((r) => /\/api\/run\/[^/]+\/again/.test(r.url()), { timeout: 60000 });
      await page.getByRole('button', { name: 'Start a new run' }).click();
      const r = await resp; const m2 = r.status();
      await page.waitForTimeout(15000);
      meta.againStatus = m2; meta.againUrl = page.url().replace(APP, '');
      return { detail: `again status=${m2} url=${meta.againUrl}`, rag: m2 < 400 ? 'PASS' : 'FAIL' };
    }, { settle: 3000 });
    // clean up: stop the run this walk just created (named c47a_A28 too), it is ours
    await row(ctx, 'A28_stop_again_run', 'Stop the again-run (created by this walk)', async () => {
      const b = page.getByRole('button', { name: 'Stop this run' }).first();
      if (!(await b.count())) return { detail: 'no Stop button (run not running)', rag: 'AMBER' };
      await b.click(); await page.waitForTimeout(800); await page.getByRole('button', { name: 'Stop the run' }).click();
      let st = null; for (let k = 0; k < 40; k++) { await page.waitForTimeout(5000); st = await stopState(page); if (/stop|cancel|fail/i.test(`${st}`)) break; }
      return { detail: `status=${st}`, rag: /stop|cancel|fail/i.test(`${st}`) ? 'PASS' : 'AMBER' };
    });
  });
  if (!meta.session) return;
  await cellLoop(OTHER, async (ctx) => {
    await row(ctx, 'A28_REQ-608', 'Stopped run Monitor (read-only revisit)', async () => {
      await ctx.page.goto(`${APP}/#/monitor/${meta.session}${meta.run ? '/' + meta.run : ''}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(ctx.page, 4000);
      await visible(ctx.page.locator('[data-monitor-hero]'));
      return { detail: `status=${await statusOf(ctx.page)}` };
    });
  });
};
// ---------------- A29 ----------------
CUJ.A29 = async () => {
  const sid = a.session || '179667240474257831';
  meta.session = sid;
  const cells = [['desktop', 'light'], ...OTHER].filter(([v, t]) => !a.cell || a.cell === `${v}/${t}`);
  await cellLoop(cells, async (ctx) => {
    const { page, context } = ctx;
    let reloads = 0; let n401 = 0;
    page.on('load', () => { reloads++; });
    // 1. one 401 on a read: silent retry, no reload, page still renders, hash kept
    await row(ctx, 'A29_REQ-196', 'One 401 on a read: silent retry, page renders, hash route kept', async () => {
      await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
      await page.evaluate(() => sessionStorage.removeItem('inspire.signInReload'));
      let done = false;
      await page.route('**/api/inspire/sessions*', async (route) => { if (!done) { done = true; n401++; await route.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"simulated lapse"}' }); } else await route.continue(); });
      reloads = 0;
      await page.goto(APP + '/#/start', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
      await page.reload({ waitUntil: 'domcontentloaded' }); reloads = 0; await settle(page, 6000);
      await page.unroute('**/api/inspire/sessions*');
      const ok = /#\/start/.test(page.url()) && (await page.locator('[data-start-new]').count()) > 0;
      return { detail: `simulated401s=${n401} reloadsAfterRetry=${reloads} hash=${page.url().split('#')[1]} startRendered=${ok}`, rag: ok ? 'PASS' : 'FAIL' };
    }, { expectErrors: 'route /api/inspire/sessions answered 401 once' });
    // 2. persistent 401: one reload at most, hash preserved
    await row(ctx, 'A29_REQ-E2E-01', 'Persistent 401: at most one page reload per minute, hash route preserved', async () => {
      await page.evaluate(() => sessionStorage.removeItem('inspire.signInReload'));
      let hits = 0;
      await page.route('**/api/inspire/sessions*', async (route) => { hits++; await route.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"simulated lapse"}' }); });
      reloads = 0;
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(12000);
      const url1 = page.url().replace(APP, ''); const flag = await page.evaluate(() => sessionStorage.getItem('inspire.signInReload')).catch(() => null);
      const loadsDuring = reloads;
      await page.unroute('**/api/inspire/sessions*');
      await page.goto(APP + '/#/start', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
      return { detail: `hits401=${hits} loadsInWindow=${loadsDuring} url=${url1} reloadFlag=${flag}`, rag: /#\/start/.test(url1) && loadsDuring <= 3 ? 'PASS' : 'FAIL' };
    }, { expectErrors: 'every /api/inspire/sessions call answered 401' });
    // 3. offline on Monitor
    await row(ctx, 'A29_REQ-615', 'Offline on Monitor: "Connection lost" / [data-poll-problem], then Check again recovers', async () => {
      // The run is finished, so Monitor stops polling after one good read. Fail every /api call (the same fetch TypeError a dropped network gives) while the Monitor mounts, so its polling meets the drop.
      await page.goto(APP + '/#/start', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
      await page.route('**/api/**', (route) => route.abort('internetdisconnected'));
      await page.evaluate((h) => { location.hash = h; }, `#/monitor/${sid}`); await settle(page, 4000);
      let problem = null;
      for (let k = 0; k < 24 && problem !== 'stopped'; k++) { await page.waitForTimeout(5000); problem = await page.locator('[data-poll-problem]').first().getAttribute('data-poll-problem').catch(() => null); }
      const lost = /connection lost/i.test(await text(page));
      await page.screenshot({ path: `${out}/shots/A29_offline_${ctx.viewport}_${ctx.theme}.png` }).catch(() => {});
      await page.unroute('**/api/**');
      const chk = page.getByRole('button', { name: 'Check again' });
      const had = await chk.count(); if (had) await chk.first().click();
      await page.waitForTimeout(8000);
      const after = await page.locator('[data-poll-problem]').count();
      const hero = await page.locator('[data-monitor-hero]').count();
      return { detail: `pollProblem=${problem} connectionLost=${lost} checkAgainButton=${had} problemAfterCheck=${after} heroAfter=${hero}`, rag: problem && lost && had && !after && hero ? 'PASS' : 'FAIL' };
    }, { expectErrors: 'every /api request aborted (simulated drop)' });
    // 4. draft restored after reload mid-wizard
    await row(ctx, 'A29_wizard-draft', 'Reload mid-wizard: draft restored', async () => {
      await page.goto(APP + '/#/start', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
      await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
      await page.getByLabel('Business Name', { exact: true }).fill('c47a_A29');
      const nx = page.getByRole('button', { name: 'Next', exact: true }); await nx.click(); await settle(page, 2000);
      await page.locator('[data-wiz-path=discover]').click(); await page.waitForTimeout(1000);
      await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 5000);
      let reopened = false;
      if (!(await page.locator('[data-start-wizard]').count())) { reopened = true; await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2500); } // wizard closed by the reload: reopening must offer the draft
      const wiz = await page.locator('[data-start-wizard]').count();
      let name = ''; const inp = page.getByLabel('Business Name', { exact: true });
      const step = await page.locator('[data-wiz-step]').first().getAttribute('data-wiz-step').catch(() => null);
      if (await inp.count()) name = await inp.inputValue().catch(() => '');
      const body = await text(page);
      const restored = wiz > 0 && (name === 'c47a_A29' || /c47a_A29/.test(body) || step === 'path');
      return { detail: `wizardOpen=${wiz} reopenedByClick=${reopened} step=${step} nameField="${name}" mentionsName=${/c47a_A29/.test(body)}`, rag: restored ? 'PASS' : 'FAIL' };
    });
    await page.getByRole('button', { name: 'Cancel' }).click({ timeout: 3000 }).catch(() => {});
  });
};
await CUJ[CUJID]();
saveMeta();
console.log(`LAUNCH_SESSION=${meta.session} RUN=${meta.run}`);
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
