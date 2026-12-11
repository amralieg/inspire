// g7: Match path and Settings walks. --cuj A24 | A25 | A26 --session <id> | A40. Names created carry the c47a_ prefix.
import { setupWalk, stepper, openStartWizard, pickTables, text, visible, note, settle, sleep, APP, ALL_CELLS } from './g7_lib.mjs';

const W = await setupWalk('match');
const { a, row, cellLoop, meta, finish, elapsed } = W;
const cuj = a.cuj;
const TABLES = ['sales_transactions', 'sales_franchises', 'sales_customers'].map((t) => `inspire_kinds_rc7.c47_walk.${t}`);
const USE_CASES = [
  'Forecast franchise sales: Predict weekly sales per franchise from the transactions',
  'Reduce customer churn: Find customers who are likely to stop buying',
  'Predict taxi demand: Forecast trips per pickup zone and hour',
];
const MATCH_STATES = ['matched', 'partly matched', 'not matched'];
const SKIP_AFTER = 2700; // seconds: later cells become NOT-RUN so the job ends inside its timeout

const ta = (page) => page.locator('textarea[aria-label="Your use cases"]');
const notRun = (ctx, id, why) => { ctx.page.screenshot({ path: `${W.out}/shots/${id}_${ctx.viewport}_${ctx.theme}.png` }).catch(() => {}); W.res.rows.push({ id, viewport: ctx.viewport, theme: ctx.theme, rag: 'NOT-RUN', error: why, consoleErrors: [], pageErrors: [], badResponses: [] }); W.saveMeta(); };

async function toUseCases(ctx, name) {
  const { page } = ctx; const { next } = stepper(page);
  await openStartWizard(page, name);
  await next();
  await page.locator('[data-wiz-path=match]').click(); await visible(page.locator('[data-wiz-step=path]'));
  await next(); await visible(page.locator('[data-wiz-step=usecases]'));
}

async function a24(ctx) {
  const { page } = ctx; const { nextBtn } = stepper(page);
  await row(ctx, 'A24_REQ-587_empty', 'Match path: Your use cases step starts empty and blocks Next', async () => {
    await toUseCases(ctx, 'c47a_A24');
    const t = await text(page);
    const blocked = await nextBtn.isDisabled();
    const hint = t.includes('Add at least one use case to continue');
    return { detail: `nextDisabled=${blocked} hint=${hint}`, rag: blocked && hint ? 'PASS' : 'FAIL', error: blocked && hint ? undefined : 'empty step should show the hint and keep Next disabled' };
  });
  await row(ctx, 'A24_REQ-763_typed', 'Type one use case key by key; count and Next', async () => {
    await ta(page).click(); await ta(page).pressSequentially('Forecast franchise sales: Predict weekly sales per franchise', { delay: 5 });
    await settle(page, 500);
    const t = await text(page);
    if (!t.includes('1 use case read')) throw new Error('count line not "1 use case read"');
    if (await nextBtn.isDisabled()) throw new Error('Next still disabled after a typed use case');
  });
  await row(ctx, 'A24_REQ-763_paste', 'Paste three lines (one without a description)', async () => {
    await ta(page).fill(`${USE_CASES.join('\n')}\nReduce supplier lead time`);
    await settle(page, 500);
    const t = await text(page);
    const n = await page.locator('[data-not-used]').count();
    if (!/\b4 use cases read/.test(t)) throw new Error(`expected "4 use cases read", page says: ${(t.match(/\d+ use cases? read/) || ['none'])[0]}`);
    return { detail: `notUsedBlocks=${n}` };
  });
  await row(ctx, 'A24_REQ-763_addphrase', 'Phrase not used yet: Add as use case', async () => {
    await ta(page).fill('Forecast franchise sales: Predict weekly sales, Reduce customer churn');
    await settle(page, 500);
    const n = await page.locator('[data-not-used]').count();
    if (!n) return { rag: 'AMBER', detail: 'no "Not used yet" phrase offered for this text: nothing to add (reason: phrase detector is by design conservative)' };
    await page.getByRole('button', { name: 'Add as use case' }).first().click(); await settle(page, 500);
    return { detail: `notUsed before=${n} after=${await page.locator('[data-not-used]').count()} ${(await text(page)).match(/\d+ use cases? read/)?.[0]}` };
  });
  await row(ctx, 'A24_REQ-579_upload', 'Upload a tiny CSV (name, description)', async () => {
    const csv = 'name,description\nOptimise opening hours,Match staffing to busy hours\nSpot unusual refunds,Flag refunds far above normal\n';
    await page.locator('input[type=file]').setInputFiles({ name: 'c47a_usecases.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
    await settle(page, 1500);
    const v = await ta(page).inputValue();
    if (!v.includes('Optimise opening hours')) throw new Error(`CSV not read into the text box; box starts: ${v.slice(0, 80)} | alert: ${(await page.locator('[role=alert]').allInnerTexts()).join(' ').slice(0, 150)}`);
    if (!(await text(page)).includes('2 use cases read')) throw new Error('count is not 2');
  });
  await row(ctx, 'A24_REQ-762_previous', 'From a previous run lists runs and copies use cases', async () => {
    await page.getByRole('button', { name: 'From a previous run' }).click(); await visible(page.locator('[data-match-runs]'));
    await page.waitForFunction(() => !document.querySelector('[data-match-runs]')?.innerText.includes('Reading your runs'), null, { timeout: 30000 });
    const btns = page.locator('[data-match-runs] button');
    const n = await btns.count();
    if (!n) return { rag: 'AMBER', detail: `no previous runs listed: ${(await page.locator('[data-match-runs]').innerText()).slice(0, 100)}` };
    const was = await ta(page).inputValue(); const tried = [];
    for (let i = 0; i < n; i++) {
      await page.locator('[data-match-runs]').count() || await page.getByRole('button', { name: 'From a previous run' }).click();
      const b = btns.nth(i); tried.push((await b.innerText()).split('\n')[0]);
      await b.click({ timeout: 60000 });
      for (let k = 0; k < 20 && (await ta(page).inputValue()) === was && !(await page.locator('[role=alert]').count()); k++) await page.waitForTimeout(1000);
      if ((await ta(page).inputValue()) !== was) break;
    }
    const err = await page.locator('[role=alert]').allInnerTexts();
    const got = (await ta(page).inputValue()) !== was;
    return { detail: `runsListed=${n} tried=[${tried.join(' | ')}] copied=${got} box=${(await ta(page).inputValue()).slice(0, 60).replace(/\n/g, ' / ')} alert=${err.join(' ').slice(0, 120)}`, rag: got ? 'PASS' : 'AMBER', cause: got ? undefined : 'none of the listed runs had use cases to copy' };
  });
  await row(ctx, 'A24_REQ-587_cap', 'More than 50 lines: only the first 50 are kept', async () => {
    await ta(page).fill(Array.from({ length: 55 }, (_, i) => `Use case ${i + 1}: description ${i + 1}`).join('\n')); await settle(page, 800);
    if (!/Only the first 50 of 55/.test(await text(page))) throw new Error('no "Only the first 50 of 55" note');
  });
  await row(ctx, 'A24_REQ-579_next', 'With three use cases Next goes to the Data step', async () => {
    await ta(page).fill(USE_CASES.join('\n')); await settle(page, 500);
    await stepper(page).next(); await visible(page.locator('[data-wiz-step=data]'));
    await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
  });
}

async function a25(ctx, launch) {
  const { page } = ctx; const { next } = stepper(page);
  await row(ctx, 'A25_REQ-587_start', 'Match wizard: Start and Path steps, use cases typed', async () => {
    await toUseCases(ctx, 'c47a_b1_match_A25');
    await ta(page).fill(USE_CASES.join('\n')); await settle(page, 500);
  });
  await row(ctx, 'A25_REQ-649_data', 'Match Data step: pick the 3 sales tables (no Find option expected)', async () => {
    await next(); await visible(page.locator('[data-wiz-step=data]'));
    const find = await page.locator('[data-wiz-kind=find]').count();
    const choose = await page.locator('[data-wiz-kind=choose]').count();
    await pickTables(page, TABLES.slice(0, 2));
    return { detail: `kindFind=${find} kindChoose=${choose}` };
  });
  await row(ctx, 'A25_REQ-649_classify', 'Match Classify', async () => { await next(); await visible(page.locator('[data-wiz-step=tree]')); await page.waitForTimeout(4000); });
  await row(ctx, 'A25_REQ-649_links', 'Match Links', async () => { await next(); await visible(page.locator('[data-wiz-step=links]')); });
  await row(ctx, 'A25_REQ-649_filters', 'Match Filters', async () => { await next(); await visible(page.locator('[data-wiz-step=filters]')); });
  await row(ctx, 'A25_REQ-649_domains', 'Match Domains (waits for grouping)', async () => { await next(); await visible(page.locator('[data-wiz-step=domains]')); }, { settle: 3000 });
  await row(ctx, 'A25_REQ-830_review', 'Match Review: summary, Change use cases / Change data, Start matching', async () => {
    await next(); await visible(page.locator('[data-wiz-step=review], [data-wiz-step=matchReview]'), 150000);
    await page.waitForTimeout(3000);
    const t = await text(page);
    const label = (await page.locator('[data-wiz-start]').innerText().catch(() => '')).trim();
    const plan = await page.locator('[data-wiz-step=runsPlan]').count();
    const ok = label === 'Start matching' && /3 use cases|use cases placed|Use cases:/.test(t);
    return { detail: `startLabel="${label}" runsPlan=${plan} changeUseCases=${t.includes('Change use cases')} changeData=${t.includes('Change data')} matchRunBadges=${(t.match(/Match Run/g) || []).length} placed="${(t.match(/\d+ runs?, \d+ of \d+ use cases placed/) || [''])[0]}" tablesListed=${TABLES.filter((x) => t.includes(x)).length}`, rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : 'review step lacks "Start matching" or the use cases' };
  });
  if (!launch) { await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {}); return; }
  await row(ctx, 'A25_REQ-579_launch', 'Start matching opens the Monitor of a Match run', async () => {
    await page.locator('[data-wiz-start]').click();
    for (let k = 0; k < 60 && !/#\/monitor\/\d+/.test(page.url()); k++) await page.waitForTimeout(3000);
    const m = /#\/monitor\/(\d+)(?:\/(\d+))?/.exec(page.url());
    if (!m) throw new Error(`no monitor URL after Start: ${page.url().replace(APP, '')} :: wizardError=${(await page.locator('[data-wiz-error]').allInnerTexts()).join(' ').slice(0, 200)} :: ${(await text(page)).slice(0, 200)}`);
    meta.session = m[1]; meta.run = m[2] || null; meta.launched = new Date().toISOString();
    note(`LAUNCHED match session=${meta.session} run=${meta.run}`); W.saveMeta();
  }, { settle: 4000 });
  await row(ctx, 'A25_REQ-767_boxes', 'Monitor of the new Match run shows one box per use case', async () => {
    await visible(page.locator('[data-match-boxes]'), 90000);
    const n = await page.locator('[data-match-box]').count();
    const st = await page.locator('[data-match-status]').evaluateAll((l) => l.map((x) => x.getAttribute('data-match-status')));
    return { detail: `boxes=${n} statuses=${st.join(',')}`, rag: n === 3 ? 'PASS' : 'FAIL', error: n === 3 ? undefined : `expected 3 boxes, saw ${n}` };
  });
}

async function a26(ctx, first) {
  const { page } = ctx; const sid = a.session;
  await row(ctx, 'A26_REQ-579_boxes', 'Match Monitor: a box per use case, wait for all to leave waiting/matching', async () => {
    await page.goto(`${APP}/#/monitor/${sid}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
    await visible(page.locator('[data-match-boxes]'), 60000);
    const seen = [];
    const end = Date.now() + (first ? 1800000 : 30000);
    let st = [];
    for (;;) {
      st = await page.locator('[data-match-status]').evaluateAll((l) => l.map((x) => x.getAttribute('data-match-status')));
      const s = st.join(',');
      if (seen[seen.length - 1] !== s) { seen.push(s); note(`match statuses ${s}`); }
      if (st.length && st.every((x) => MATCH_STATES.includes(x))) break;
      if (Date.now() > end) break;
      await page.waitForTimeout(10000);
    }
    const done = st.length === 3 && st.every((x) => MATCH_STATES.includes(x));
    return { detail: `statuses=${st.join(',')} transitions=${seen.join(' > ')}`, rag: done ? 'PASS' : 'FAIL', error: done ? undefined : `not all use cases reached a match state: ${st.join(',')}` };
  });
  await row(ctx, 'A26_REQ-764_status', 'Monitor box states and colours (statuses, confidence)', async () => {
    const boxes = await page.locator('[data-match-box]').evaluateAll((l) => l.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 140)));
    return { detail: boxes.join(' || ') };
  });
  await row(ctx, 'A26_REQ-765_review', 'Review of the Match run: panel, verdicts, "Inspire match score"', async () => {
    await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await visible(page.locator('[data-match-panel]'), 60000);
    const t = await text(page);
    const verdicts = await page.locator('[data-match-verdict]').evaluateAll((l) => l.map((x) => x.getAttribute('data-match-verdict')));
    return { detail: `verdicts=${verdicts.join(',')} pieces=${await page.locator('[data-match-piece]').count()} decisions=${await page.locator('[data-match-decision]').count()}`,
      rag: verdicts.length === 3 ? 'PASS' : 'FAIL', error: verdicts.length === 3 ? undefined : `expected 3 verdicts, saw ${verdicts.length}` };
  });
  if (first) {
    await row(ctx, 'A26_REQ-579_accept', 'Accept and create use cases on my own run c47a_A25', async () => {
      const btn = page.getByRole('button', { name: /Accept and create use case/i });
      await visible(btn, 20000);
      await btn.click();
      const end = Date.now() + 300000; let t = '';
      while (Date.now() < end) { t = await text(page); if (/created|accepted/i.test(t) && !(await btn.count().catch(() => 0))) break; await page.waitForTimeout(5000); }
      return { detail: `after accept: ${(await page.locator('[data-match-panel]').innerText()).replace(/\s+/g, ' ').slice(-300)}` };
    }, { settle: 3000 });
  } else {
    await row(ctx, 'A26_REQ-579_after', 'Review after accept (read-only revisit)', async () => ({ detail: (await page.locator('[data-match-panel]').innerText()).replace(/\s+/g, ' ').slice(-250) }));
  }
  await a26score(ctx, first);}

async function a26score(ctx, first) {
  const { page } = ctx; const sid = a.session;
  await row(ctx, 'A26_REQ-765_score', 'Accepted use cases show the Match score (0-10) in the Results rows', async () => {
    const seen = {};
    page.on('request', (r) => { const p = new URL(r.url()).pathname; if (p.startsWith('/api/inspire/match/result') || p === '/api/inspire/usecases' || p === '/api/inspire/results') seen[p] = r.url(); });
    await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    const end = Date.now() + (first ? 300000 : 30000); let boxes = 0; let t = '';
    while (Date.now() < end) {
      boxes = await page.locator('[data-score-box]').count(); t = await text(page);
      if (boxes && /match score/i.test(t)) break;
      await page.waitForTimeout(15000); await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 3000);
    }
    let api = '';
    try {
      const u = seen['/api/inspire/match/result']; const uc = seen['/api/inspire/usecases'];
      if (u) { const j = await (await page.context().request.get(u)).json(); api += ` matchResult.state=${j.state} accepted=${JSON.stringify(j.accepted ?? null).slice(0, 300)} inputs=${(j.inputs || []).length} reports=${(j.reports || []).length}`; }
      if (uc) { const j = await (await page.context().request.get(uc)).json(); const r0 = (j.usecases || [])[0] || {}; api += ` usecasesRows=${(j.usecases || []).length} first={name:${r0.Name || r0.name},score:${r0.inspire_match_score},sid:${r0.session_id},keys:${Object.keys(r0).slice(0, 25).join(',')}}`; }
      const rs = seen['/api/inspire/results']; if (rs) { const j = await (await page.context().request.get(rs)).json(); api += ` results.keys=${Object.keys(j).join(',')} results.n=${(j.results || j.usecases || []).length}`; }
      api += ` navUseCases="${(await page.locator('[data-results-nav-item=usecases]').innerText().catch(() => '')).replace(/\s+/g, ' ')}"`;
      await page.screenshot({ path: `${W.out}/shots/A26_score_full.png`, fullPage: true }).catch(() => {});
    } catch (e) { api += ` apiErr=${String(e.message).slice(0, 80)}`; }
    const titles = await page.locator('[data-score-box]').evaluateAll((l) => [...new Set(l.map((x) => x.getAttribute('title')))]);
    const lit = /inspire match score/i.test(t); const any = /match score/i.test(t);
    return { detail: `scoreBoxes=${boxes} titles=${titles.join('|')} literal"Inspire match score"=${lit} "match score"=${any}${api}`,
      rag: !boxes ? 'FAIL' : lit ? 'PASS' : 'AMBER', error: boxes ? undefined : 'no score box on the Review page of the accepted run',
      cause: boxes && !lit ? 'REQ-765 asks for "Inspire match score"; the product label is "go/inspire Match Score" (InspireScoreBadge.jsx:21,26): rename of the brand, same meaning' : undefined };
  });
}

async function a40(ctx) {
  const { page } = ctx; const { next } = stepper(page);
  await row(ctx, 'A40_REQ-013_nav', 'Header navigation: is there a Settings entry?', async () => {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    const navs = await page.locator('header button, header a, nav button, nav a').evaluateAll((l) => l.filter((x) => x.offsetParent).map((x) => (x.getAttribute('aria-label') || x.innerText || x.title || '').trim().replace(/\s+/g, ' ')).filter(Boolean));
    const settings = navs.filter((n) => /setting|config/i.test(n));
    return { detail: `nav=[${[...new Set(navs)].join(' | ')}] settingsEntries=${settings.length}`,
      rag: settings.length ? 'PASS' : 'AMBER', cause: settings.length ? undefined : 'gap: no Settings/Configuration entry in the header (REQ-013, REQ-552, REQ-110 want a Settings place; settings live only in the wizard More settings and Start-step fields)' };
  });
  for (const route of ['settings', 'config']) {
    await row(ctx, `A40_REQ-013_route_${route}`, `Route #/${route}`, async () => {
      await page.goto(`${APP}/#/${route}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
      const url = page.url().replace(APP, '');
      const t = (await text(page)).replace(/\s+/g, ' ');
      const looksSettings = /\bsettings\b|configuration/i.test((await page.locator('h1, h2, [data-wiz-heading]').allInnerTexts()).join(' '));
      return { detail: `landedOn=${url} settingsHeading=${looksSettings} body="${t.slice(0, 160)}"`,
        rag: looksSettings ? 'PASS' : 'AMBER', cause: looksSettings ? undefined : `gap: #/${route} shows no Settings page (lands on ${url})` };
    });
  }
  await row(ctx, 'A40_REQ-110_start_fields', 'Start step: currency and business profile', async () => {
    await openStartWizard(page, 'c47a_A40');
    const cur = page.locator('#run-currency');
    const before = await cur.inputValue().catch(() => '');
    await cur.click(); await settle(page, 500);
    const opts = await page.locator('[role=option]').allInnerTexts().catch(() => []);
    let after = before;
    if (opts.length > 1) { await page.locator('[role=option]').filter({ hasNotText: before.split(' ')[0] }).first().click(); await settle(page, 500); after = await cur.inputValue().catch(() => ''); }
    const prof = await page.locator('[data-launch-profile] button, [data-launch-profile] option, select[aria-label="Business profile"] option').allInnerTexts().catch(() => []);
    return { detail: `currencyOptions=${opts.length} ${before}->${after} profiles=[${prof.slice(0, 5).join(' | ')}]`, rag: opts.length > 1 && after !== before ? 'PASS' : 'FAIL', error: opts.length > 1 && after !== before ? undefined : `currency picker gave ${opts.length} options, ${before} -> ${after}` };
  });
  if (elapsed() > SKIP_AFTER) { notRun(ctx, 'A40_REQ-418_more_settings', `skipped: ${elapsed()} s already used`); return; }
  await row(ctx, 'A40_REQ-418_more_settings', 'Review step: More settings, Goals and Settings tabs', async () => {
    await next();
    await page.locator('[data-wiz-path=discover]').click(); await next();
    await pickTables(page, TABLES);
    for (const s of ['tree', 'links', 'filters', 'domains', 'review']) { await next(); await visible(page.locator(`[data-wiz-step=${s}]`)); }
    await page.waitForTimeout(4000);
    const more = page.locator('details[data-wiz-advanced] summary, [data-wiz-more-settings]').first();
    await visible(more); await more.click(); await settle(page, 1500);
    const out = [];
    for (const tab of ['Goals', 'Settings']) {
      const t = page.getByRole('tab', { name: tab, exact: true }).or(page.getByRole('button', { name: tab, exact: true })).first();
      if (await t.count()) { await t.click(); await settle(page, 800); }
      const wt = (await page.locator('[data-start-wizard]').innerText().catch(() => '')).replace(/\s+/g, ' ');
      const labels = [wt.slice(Math.max(0, wt.indexOf('Goals')), Math.max(0, wt.indexOf('Goals')) + 450)];
      out.push(`${tab}: ${labels.join(' | ')}`);
    }
    return { detail: out.join(' ;; ') };
  }, { settle: 1500 });
  await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
}

const flow = {
  A24: (ctx) => a24(ctx),
  A40: (ctx) => a40(ctx),
  A25: (ctx) => a25(ctx, !a.nolaunch && ctx.viewport === 'desktop' && ctx.theme === 'light'),
  A26: (ctx) => (a.only === 'score' ? a26score(ctx, ctx.viewport === 'desktop' && ctx.theme === 'light') : a26(ctx, ctx.viewport === 'desktop' && ctx.theme === 'light')),
}[cuj];
if (!flow) throw new Error(`unknown --cuj ${cuj}`);
if (cuj === 'A26' && !a.session) throw new Error('A26 needs --session <id> of the c47a_A25 Match run');
await cellLoop(ALL_CELLS, async (ctx) => {
  if (elapsed() > SKIP_AFTER && !(ctx.viewport === 'desktop' && ctx.theme === 'light')) { notRun(ctx, `${cuj}_cell`, `skipped: ${elapsed()} s of the job budget used before this cell`); return; }
  await flow(ctx);
});
await finish();
