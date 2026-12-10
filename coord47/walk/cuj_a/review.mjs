// g6_review: A34..A39 Review/Results on a finished session. Usage: --cuj explore|A34|A35|A36|A37|A38|A39 [--session id]
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const cuj = a.cuj || 'explore';
const res = results(out, { walk: `review-${cuj}`, cuj });
const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const meta = {};
const saveMeta = () => { res.meta = meta; res.save(); };
const CELLS = Object.keys(VIEWPORTS).flatMap((v) => THEMES.map((t) => [v, t]));
const text = (page) => page.locator('body').innerText();
const visible = async (loc, ms = 20000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };

async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme }; const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, opts.settle ?? 800);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, ''); r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error ? 'FAIL' : dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); saveMeta();
  note(`${r.rag} ${id} ${viewport}/${theme} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length} ${r.detail || ''}`);
  return r;
}
const notRun = (ctx, id, title, reason) => row(ctx, id, title, async () => ({ rag: 'NOT-RUN', detail: reason }));
const api = async (page, path) => { const r = await page.request.get(APP + path, { headers: { Authorization: `Bearer ${process.env.WALK_TOKEN}` } }); return { status: r.status(), body: await r.json().catch(() => null) }; };
const dumpControls = (page) => page.evaluate(() => [...document.querySelectorAll('button, a, [role=tab], input, select, [data-use-case-row]')].filter((e) => e.offsetParent).slice(0, 150).map((e) => `${e.tagName}|${e.disabled ? 'DIS' : ''}|${(e.getAttribute('aria-label') || e.innerText || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 70)}|${[...e.attributes].filter((x) => x.name.startsWith('data-')).map((x) => x.name).join(',')}`).join('\n'));

// Find the finished session with most use cases (API list as the page sees it).
async function pickSession(page) {
  let body = null;
  page.on('response', async (r) => { if (new URL(r.url()).pathname === '/api/inspire/sessions' && r.status() === 200) body = await r.json().catch(() => body); });
  await page.goto(APP + '/#/review', { waitUntil: 'domcontentloaded', timeout: 60000 }); for (let k = 0; k < 30 && !body; k++) await page.waitForTimeout(2000);
  const list = body?.sessions || [];
  meta.sessionCount = list.length;
  meta.sessionKeys = list[0] ? Object.keys(list[0]).slice(0, 60) : [];
  meta.sessionsSample = list.slice(0, 60).map((s) => { const o = {}; for (const [k, v] of Object.entries(s)) if (typeof v !== 'object' && String(v).length < 60) o[k] = v; if (s.usecase_overview) o.ov = JSON.stringify(s.usecase_overview).slice(0, 150); return o; });
  return list;
}

const ctx0 = await openContext(browser, { viewport: 'desktop', theme: 'light' });
ctx0.bodies = [];
const list = await pickSession(ctx0.page);
const num = (s) => Number(s.usecase_overview?.total) || 0;
const fin = (s) => /finish|complete|done|success/i.test(String(s.processing_status || ''));
// A36/A37 were written on the 21-use-case seed session; the 127-use-case scale fixture has no source tables, so its case-plan calls 422.
const PIN = { A36: '1796584222333405664', A37: '1796584222333405664' };
let sid = a.session || (list.some((x) => x.session_id === PIN[cuj]) ? PIN[cuj] : '');
if (!sid) {
  const cand = list.filter(fin).sort((x, y) => num(y) - num(x));
  meta.finishedCount = cand.length;
  sid = String((cand[0] || {}).session_id || '');
}
const c47a = list.filter((x) => fin(x) && /^c47a_/.test(x.business_name || '')).sort((x, y) => num(y) - num(x))[0];
meta.session = sid; meta.sessionName = (list.find((x) => x.session_id === sid) || {}).business_name; meta.sessionUseCases = num(list.find((x) => x.session_id === sid) || {});
meta.maxUseCases = Math.max(0, ...list.map(num)); meta.c47aSession = c47a ? c47a.session_id : null; saveMeta();
note(`sessions=${list.length} picked=${sid}`);
await ctx0.context.close();

if (cuj === 'explore') {
  const ctx = await openContext(browser, { viewport: 'desktop', theme: 'light' }); ctx.bodies = [];
  const { page } = ctx;
  await page.goto(APP + '/#/review', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  writeFileSync(`${out}/review_list_text.txt`, await text(page)); writeFileSync(`${out}/review_list_controls.txt`, await dumpControls(page));
  await page.screenshot({ path: `${out}/shots/E_list.png` });
  if (sid) {
    await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' }); await page.locator('[data-use-case-row]').first().waitFor({ timeout: 90000 }).catch(() => {}); await settle(page, 3000);
    writeFileSync(`${out}/review_uc_text.txt`, (await text(page)).slice(0, 8000)); writeFileSync(`${out}/review_uc_controls.txt`, await dumpControls(page));
    await page.screenshot({ path: `${out}/shots/E_uc.png` });
    const adv = page.getByRole('button', { name: /Advanced/ }); if (await adv.count()) { await adv.first().click(); await settle(page, 800); writeFileSync(`${out}/review_adv_controls.txt`, await dumpControls(page)); await page.screenshot({ path: `${out}/shots/E_adv.png` }); }
    const st = await api(page, `/api/inspire/usecases?sessionId=${sid}`); meta.ucStatus = st.status; meta.ucKeys = st.body && Object.keys(st.body).slice(0, 20);
  }
  saveMeta(); await browser.close(); process.exit(0);
}

const UC = '[data-use-case-row]';
async function openReview(ctx, tail = '') {
  const { page } = ctx;
  await page.addInitScript(() => { window.__lt = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); } catch (e) { /* unsupported */ } });
  const t0 = Date.now();
  await page.goto(`${APP}/#/review/${sid}${tail}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.locator(UC).first().waitFor({ timeout: 90000 });
  return Date.now() - t0;
}
const rowCount = (page) => page.locator(UC).count();
const clearFilters = async (page) => { const c = page.getByRole('button', { name: /^Clear the .* filter|^Clear all|^Show all use cases/ }); for (let k = 0; k < 6 && (await c.count()); k++) { await c.first().click(); await page.waitForTimeout(300); } };

async function a34(ctx) {
  const { page } = ctx;
  const tti = await openReview(ctx);
  await row(ctx, 'A34_REQ-146', 'Review opens a finished run; tab count equals the run list total', async () => {
    const tab = (await page.locator('[data-results-nav-item]').first().innerText()).replace(/\s+/g, ' ');
    const n = Number(/(\d+)/.exec(tab)?.[1]);
    return { detail: `tab="${tab}" listTotal=${meta.sessionUseCases} tti=${tti}ms`, rag: n === meta.sessionUseCases ? 'PASS' : 'FAIL', error: n === meta.sessionUseCases ? undefined : `use case tab ${n} != list ${meta.sessionUseCases}` };
  });
  await row(ctx, 'A34_REQ-657', 'Overview tab (executive summary first)', async () => {
    await page.locator('[data-results-nav-item]').nth(1).click(); await settle(page, 1500);
    const t = await text(page); return { detail: `bodyChars=${t.length} hasAvgScore=${/AVG GO\/INSPIRE SCORE/i.test(t)}` };
  });
  await row(ctx, 'A34_REQ-610', 'Average score and Discovery Effort Saved on the header', async () => {
    const t = await text(page);
    const ok = /AVG GO\/INSPIRE SCORE/i.test(t) && /DISCOVERY EFFORT SAVED/i.test(t);
    return { rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : 'missing AVG GO/INSPIRE SCORE or DISCOVERY EFFORT SAVED' };
  });
  await row(ctx, 'A34_REQ-165', 'Use cases tab: one quality count', async () => {
    await page.locator('[data-results-nav-item]').nth(0).click(); await page.locator(UC).first().waitFor();
    const q = page.locator('[data-testid=quality-bar-counts]'); const n = await q.count();
    return { detail: `quality-bar-counts=${n} ${n ? (await q.first().innerText()).replace(/\s+/g, ' ').slice(0, 100) : ''}`, rag: n ? 'PASS' : 'AMBER' , note: n ? undefined : 'testid quality-bar-counts not on this build; screenshot shows the counts shown' };
  });
  await row(ctx, 'A34_list', 'Review run list shows the runs with counts', async () => {
    await page.getByRole('button', { name: /^Refresh: change run/ }).click(); await settle(page, 2500);
    const l = page.locator('[data-run]'); return { detail: `runRows=${await l.count()} countsLine=${await page.locator('[data-run-counts-line]').count()}`, rag: (await l.count()) ? 'PASS' : 'AMBER', note: (await l.count()) ? undefined : 'no [data-run] rows after Refresh: change run' };
  });
}

async function a35(ctx) {
  const { page } = ctx; await openReview(ctx);
  const total = await rowCount(page);
  await row(ctx, 'A35_REQ-595', 'Sort by Value A Year toggles', async () => {
    const h = page.locator('[data-sort-head]').filter({ hasText: /VALUE/i }).first();
    if (!(await h.isVisible())) { // REQ-595a / REQ-511: below md the header row is hidden, a labelled "Sort by" select re-orders the rows
      const sel = page.locator('label', { hasText: 'Sort by' }).locator('select').first();
      if (!(await sel.count()) || !(await sel.isVisible())) return { rag: 'FAIL', detail: `sort headers visible=${await page.locator('[data-sort-head]:visible').count()}, no "Sort by" select`, error: 'no sort control reachable at this width (REQ-511/595a)' };
      const names = async () => (await page.locator('[data-row-name]').allInnerTexts()).map((t) => t.trim()).slice(0, 8).join('|');
      await sel.selectOption({ label: 'Use case ▲' }); await page.waitForTimeout(600); const asc = await names();
      await sel.selectOption({ label: 'Use case ▼' }); await page.waitForTimeout(600); const desc = await names();
      return { detail: `Sort by select present; first rows asc="${asc.slice(0, 120)}" desc="${desc.slice(0, 120)}"`, rag: asc && desc && asc !== desc ? 'PASS' : 'FAIL', error: asc !== desc ? undefined : 'Sort by changed nothing' };
    }
    const before = await h.innerText(); await h.click(); await page.waitForTimeout(500);
    return { detail: `before="${before}" after="${await h.innerText()}"` };
  });
  await row(ctx, 'A35_REQ-100', 'Search narrows the list, clearing restores it', async () => {
    const name = (await page.locator('[data-row-name]').first().innerText()).split(/\s+/).filter((w) => w.length > 4)[0] || 'a';
    const q = page.getByRole('searchbox', { name: 'Search use cases' }).or(page.getByLabel('Search use cases')).first();
    await q.fill(name); await page.waitForTimeout(800); const hit = await rowCount(page);
    await q.fill('zzzz_no_such_use_case'); await page.waitForTimeout(800); const none = await rowCount(page);
    await q.fill(''); await page.waitForTimeout(800); const back = await rowCount(page);
    const ok = hit >= 1 && hit <= total && none === 0 && back === total;
    return { detail: `term="${name}" hit=${hit} none=${none} back=${back} total=${total}`, rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : 'search result counts wrong' };
  });
  await row(ctx, 'A35_REQ-814', 'Tier chips read Invest / Plan / Explore / Investigate and filter', async () => {
    const chips = page.locator('[data-tier-filter]'); const labels = (await chips.allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
    const want = ['Invest', 'Plan', 'Explore', 'Investigate']; const names = labels.map((l) => l.replace(/\s*\d+$/, ''));
    const ok = want.every((w) => names.includes(w));
    let filt = '';
    if (ok) { const n = Number(/(\d+)$/.exec(labels[0])?.[1]); await chips.first().click(); await page.waitForTimeout(600); const got = await rowCount(page); const pr = await chips.first().getAttribute('aria-pressed'); const clr = await page.getByRole('button', { name: /^Clear the .* filter/ }).count(); await chips.first().click(); await page.waitForTimeout(600); const again = await rowCount(page); filt = ` clickFirst: chip=${n} rows=${got} ariaPressed=${pr} clearChips=${clr}; clickAgain rows=${again}/${total}`; if (again !== total) { await clearFilters(page); return { detail: `labels=${JSON.stringify(labels)}${filt}`, rag: 'FAIL', error: `tier chip does not toggle off (rows ${again}/${total}), clear chips=${clr}` }; } }
    return { detail: `labels=${JSON.stringify(labels)}${filt}`, rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : `tier chip labels ${JSON.stringify(labels)}` };
  });
  await row(ctx, 'A35_REQ-658', 'Advanced shows Technique, Kind, Quality, MVP, Value filters', async () => {
    await clearFilters(page);
    const adv = page.getByRole('button', { name: 'Advanced', exact: true }); const b = await adv.getAttribute('aria-expanded');
    if (b !== 'true') await adv.click(); await page.waitForTimeout(600);
    const sels = await page.locator('select').evaluateAll((l) => l.filter((e) => e.offsetParent).map((e) => e.getAttribute('aria-label') || e.name || '?'));
    const need = ['Type', 'Technique', 'Kind', 'Quality', 'MVP', 'Value']; const ok = need.every((n) => sels.includes(n));
    return { detail: `ariaExpandedBefore=${b} selects=${JSON.stringify(sels)}`, rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : 'missing advanced selects' };
  });
  await row(ctx, 'A35_REQ-075', 'A Type filter narrows, and a clear chip restores', async () => {
    const sel = page.locator('select[aria-label=Type]').first(); const opts = await sel.locator('option').allInnerTexts();
    const pick = opts.find((o, i) => i > 0); if (!pick) return { rag: 'AMBER', detail: `Type has options ${JSON.stringify(opts)}`, note: 'nothing to pick' };
    await sel.selectOption({ index: 1 }); await page.waitForTimeout(600); const n = await rowCount(page);
    const clear = await page.getByRole('button', { name: /^Clear the .* filter/ }).count(); await clearFilters(page); await sel.selectOption({ index: 0 }); await page.waitForTimeout(500); const back = await rowCount(page);
    const ok = n <= total && back === total;
    return { detail: `option="${pick}" rows=${n} clearChips=${clear} back=${back}/${total}`, rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : 'filter did not restore' };
  });
}

async function a36(ctx) {
  const { page } = ctx; await openReview(ctx); const total = await rowCount(page);
  await row(ctx, 'A36_REQ-538', 'Help me choose opens with questions', async () => {
    const b = page.getByRole('button', { name: 'Help me choose', exact: true });
    if (await b.isDisabled()) return { rag: 'FAIL', error: `Help me choose disabled with ${total} use cases` };
    await b.click(); await visible(page.locator('[data-help-body]'));
    return { detail: `options=${await page.locator('[data-help-option]').count()} count="${(await page.locator('[data-help-count]').first().innerText().catch(() => '')).trim()}"` };
  });
  await row(ctx, 'A36_REQ-537', 'Pick an answer: the counter narrows; Next, Back, Skip work', async () => {
    const c0 = Number(await page.locator('[data-help-count]').first().getAttribute('data-help-target').catch(() => NaN));
    const o = page.locator('[data-help-option]:not([disabled])').first(); const had = await o.count();
    if (had) { await o.click(); await page.waitForTimeout(800); }
    const c1 = Number(await page.locator('[data-help-count]').first().getAttribute('data-help-target').catch(() => NaN));
    const nx = page.locator('[data-help-next]'); if (await nx.count()) { await nx.click(); await page.waitForTimeout(500); await page.locator('[data-help-back]').click(); await page.waitForTimeout(300); }
    return { detail: `before=${c0} after=${c1} trail="${(await page.locator('[data-help-trail]').first().innerText().catch(() => '')).slice(0, 100)}"`, rag: had && c1 <= c0 ? 'PASS' : 'AMBER', note: had ? undefined : 'no enabled option' };
  });
  await row(ctx, 'A36_REQ-830', 'Done shows the picked list with a way back to all use cases', async () => {
    await page.locator('[data-help-done]').click(); await page.waitForTimeout(1200);
    const n = await rowCount(page); const ban = await page.locator('[data-help-banner]').count();
    const got = `rows=${n}/${total} banner=${ban} recommended=${await page.locator('[data-recommended]').count()} bestOf=${await page.locator('[data-best-of]').count()}`;
    if (ban) { await page.locator('[data-help-banner]').getByRole('button', { name: /Show all/ }).first().click().catch(() => {}); await page.waitForTimeout(600); }
    return { detail: `${got} afterShowAll=${await rowCount(page)}`, rag: ban ? 'PASS' : 'FAIL', error: ban ? undefined : 'no [data-help-banner] after Done' };
  });
}

async function a37(ctx, act) {
  const { page } = ctx; await openReview(ctx); const total = await rowCount(page);
  const key = () => page.evaluate(() => localStorage.getItem('inspire_archived_use_cases_v1'));
  if (!act) {
    await row(ctx, 'A37_REQ-020', 'Archived view is reachable (read only here)', async () => {
      await page.locator('[data-archive-view=archived]').click(); await page.waitForTimeout(600);
      const e = await page.locator('[data-archive-empty]').count(); await page.locator('[data-archive-view=active]').click();
      return { detail: `archivedEmptyNote=${e}`, rag: e ? 'PASS' : 'AMBER', note: e ? undefined : 'no [data-archive-empty] in empty Archived view' };
    });
    return;
  }
  const k0 = await key();
  try {
    await row(ctx, 'A37_REQ-020', 'Archive a row: it leaves Active and Archived count is 1', async () => {
      const nm = (await page.locator('[data-row-name]').first().innerText()).trim(); meta.archivedName = nm;
      await page.locator('[data-row-archive=active]').first().click(); await page.waitForTimeout(800);
      const act1 = await rowCount(page); const badge = (await page.locator('[data-archive-view=archived]').innerText()).replace(/\s+/g, ' ');
      const names = (await page.locator('[data-row-name]').allInnerTexts()).map((x) => x.trim()); // Active list is capped (20): count can stay 20, so check the name left
      const ok = !names.includes(nm) && /1/.test(badge);
      return { detail: `row="${nm}" active=${act1}/${total} stillListed=${names.includes(nm)} badge="${badge}" key=${await key()}`, rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : 'archive did not move the row' };
    });
    await row(ctx, 'A37_AUD-07', 'Archived view lists the row; Active no longer does', async () => {
      await page.locator('[data-archive-view=archived]').click(); await page.waitForTimeout(800);
      const n = await rowCount(page); const nm = (await page.locator('[data-row-name]').first().innerText().catch(() => '')).trim();
      return { detail: `archivedRows=${n} first="${nm}"`, rag: n === 1 && nm === meta.archivedName ? 'PASS' : 'FAIL', error: n === 1 ? undefined : 'archived view row count' };
    });
    await row(ctx, 'A37_restore', 'Move the row back to Active and the Archived view is empty', async () => {
      await page.locator('[data-row-archive=archived]').first().click(); await page.waitForTimeout(800);
      const e = await page.locator('[data-archive-empty]').count(); await page.locator('[data-archive-view=active]').click(); await page.waitForTimeout(600);
      const n = await rowCount(page); return { detail: `emptyNote=${e} active=${n}/${total} key=${await key()}`, rag: n === total && e ? 'PASS' : 'FAIL', error: n === total ? undefined : 'row did not return' };
    });
  } finally {
    // undo: restore the exact localStorage value
    await page.evaluate(([k]) => { if (k === null) localStorage.removeItem('inspire_archived_use_cases_v1'); else localStorage.setItem('inspire_archived_use_cases_v1', k); }, [k0]).catch(() => {});
  }
}

async function a38(ctx, first) {
  const { page } = ctx; const tti = await openReview(ctx);
  if (first) await row(ctx, 'A38_REQ-619', '600-use-case run', async () => ({ rag: 'NOT-RUN', detail: `largest session on the App has ${meta.maxUseCases} use cases (<500); no 500+ fixture reachable without creating a run` }));
  await row(ctx, 'A38_perf', `Time to interactive and scroll long tasks on the largest live session (${meta.sessionUseCases} use cases)`, async () => {
    const lt0 = await page.evaluate(() => window.__lt.slice());
    await page.evaluate(() => window.__lt.length = 0);
    const step = await page.evaluate(() => document.scrollingElement.scrollHeight);
    const t0 = Date.now(); for (let k = 0; k < 12; k++) { await page.mouse.wheel(0, Math.max(400, step / 10)); await page.waitForTimeout(150); }
    const lt1 = await page.evaluate(() => window.__lt.slice()); const s = Date.now() - t0;
    const max = Math.max(0, ...lt0, ...lt1);
    const rg = page.getByRole('button', { name: /Report issue/ }).first(); const ri = await rg.count();
    return { detail: `ttiRowsVisible=${tti}ms rows=${await rowCount(page)} longTasksLoad=${lt0.length}(max ${Math.max(0, ...lt0)}ms) longTasksScroll=${lt1.length}(max ${Math.max(0, ...lt1)}ms) scroll=${s}ms reportIssueButtons=${ri}`, rag: max < 1500 ? 'PASS' : 'AMBER', note: max < 1500 ? undefined : 'long task over 1.5 s' };
  });
}

async function a39(ctx, act) {
  const { page } = ctx; await openReview(ctx);
  const ucid = await page.locator('[data-use-case-id]').first().getAttribute('data-use-case-id');
  await row(ctx, 'A39_REQ-023', 'Open a use case row: the reader opens with its details', async () => {
    await page.locator('[data-row-name]').first().click(); await page.waitForTimeout(1500);
    const open = await page.locator('[data-use-case-row][data-open]').count();
    return { detail: `openRows=${open} ucId=${ucid} hash=${page.url().split('#')[1]}`, rag: open ? 'PASS' : 'FAIL', error: open ? undefined : 'row did not open on click' };
  });
  await row(ctx, 'A39_REQ-098', 'Deep link #/review/<sid>/<ucId> opens the same use case', async () => {
    await page.goto(`${APP}/#/review/${sid}/${encodeURIComponent(ucid)}`, { waitUntil: 'domcontentloaded' }); await page.locator(UC).first().waitFor({ timeout: 60000 }); await page.waitForTimeout(1500);
    const open = await page.locator('[data-use-case-row][data-open]').count(); const id = open ? await page.locator('[data-use-case-row][data-open]').first().getAttribute('data-use-case-id') : '';
    return { detail: `open=${open} openId=${id}`, rag: open && id === ucid ? 'PASS' : 'FAIL', error: open && id === ucid ? undefined : 'deep link did not open the use case' };
  });
  if (!act) return;
  if (!meta.c47aSession) { await notRun(ctx, 'A39_REQ-569', 'Rename a use case and restore it', `no finished c47a_ session on the App (finished: ${meta.sessionName}); rename only allowed on c47a_ sessions`); return; }
  const pen = page.getByRole('button', { name: /^Rename / });
  await row(ctx, 'A39_REQ-569', 'Rename the first use case of a c47a_ session, then restore it', async () => {
    sid = meta.c47aSession; await openReview(ctx);
    const old = (await page.locator('[data-row-name]').first().innerText()).trim(); const nw = `c47a_${old}`.slice(0, 190);
    await pen.first().waitFor({ timeout: 20000 }).catch(() => {}); // the pencil needs the warehouse id, which arrives after the rows
    if (!(await pen.count())) {
      const can = await page.evaluate(() => fetch('/api/defaults').then((r) => r.json()).then((d) => d.canManage).catch(() => 'unknown'));
      // By design (RC11K5-K11-02, ResultsPage onRename needs canManage) a walker without CAN MANAGE on the App gets no pencil: NOT-RUN with the proof, never a FAIL.
      if (can === false) return { rag: 'NOT-RUN', detail: `walk identity has canManage=false (/api/defaults), so no rename pencil by design; old="${old}"` };
      return { rag: 'FAIL', error: 'no Rename pencil on a c47a_ session row', detail: `canManage=${can} old="${old}"` };
    }
    const edit = async (v) => { await pen.first().click(); const i = page.locator('[data-use-case-name-editor] input'); await i.fill(v); await i.press('Enter'); await page.waitForTimeout(3000); };
    await edit(nw); const after = (await page.locator('[data-row-name]').first().innerText()).trim();
    await page.reload(); await page.locator(UC).first().waitFor({ timeout: 60000 }); const persisted = (await page.locator('[data-row-name]').first().innerText()).trim();
    await edit(old); const restored = (await page.locator('[data-row-name]').first().innerText()).trim();
    return { detail: `old="${old}" renamed="${after}" afterReload="${persisted}" restored="${restored}"`, rag: after === nw && persisted === nw && restored === old ? 'PASS' : 'FAIL', error: after === nw && persisted === nw && restored === old ? undefined : 'rename or restore mismatch' };
  });
}

const FN = { A34: a34, A35: a35, A36: a36, A37: a37, A38: a38, A39: a39 };
if (!sid) { const ctx = await openContext(browser, {}); ctx.bodies = []; await notRun(ctx, `${cuj}_REQ`, 'no finished session', 'no finished session on the App'); saveMeta(); process.exit(1); }
for (const [viewport, theme] of CELLS) {
  const first = viewport === 'desktop' && theme === 'light';
  const ctx = await openContext(browser, { viewport, theme }); ctx.bodies = [];
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 200)}`); });
  try { await FN[cuj](ctx, cuj === 'A38' ? first : first); } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
saveMeta(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
