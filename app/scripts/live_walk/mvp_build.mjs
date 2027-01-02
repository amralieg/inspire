// REQ-329 / REQ-199 / REQ-330 / REQ-331 (Critical): MVP App build journey on one use case, one phase per run (a build takes minutes).
// Usage: mvp_build.mjs <name> -- [--session ID] [--uc "<use case title>"] --phase build|rebuild|check [--run <implement_run_id>] [--grouping <column>] [--new-app use_case|domain|business] [--wait-min N] [--fault]
//   build:   Build MVP with a Grouping other than the recommended one (or --grouping <column>), wait for a new finished build in the build record (spec_version or run id), read the built App's /api/filters grouping (REQ-329),
//            ask Genie a table question through walkask330.mjs (REQ-330), scan the build page for a repair round (REQ-331).
//            --fault (test only, off by default) adds test_fault: true to the build spec, so the first attempt fails with "result is too large" and the repair round runs.
//   rebuild: Add or change features, vibe "Use Global grouping: fit one model for all groups", Rebuild, wait for a new finished build; PROVEN only when the App had column grouping before, has none after, and the build group_by setting is all (REQ-199).
// Writes ${out}/rows.txt: ROW <REQ> PROVEN|FAIL|NOT-TRIGGERED <evidence>.
import { writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { args, launch, openContext, settle, results, mark, since, APP, currentToken, closePermission, appGet } from './walklib.mjs';
import { presentWithin, wizardLoading, startBlockedReason, verdict1635, verdict1640, verdictAppWalk } from './mvpChecks.mjs';
import { findSession, useCaseList } from './walk432.mjs';
import { openBuildMvp } from './buildMvp.mjs';
import { storedNameOfUseCase } from '../../frontend/src/lib/useCaseFields.js';

export const GLOBAL_VIBE = 'Use Global grouping: fit one model for all groups';
export async function openFeaturesDialog(page) {
  await closePermission(page);
  await page.getByRole('button', { name: /^Add or change features/ }).first().click();
  const d = page.locator('[data-vibe-features-dialog]'); await d.waitFor({ timeout: 20000 });
  return d;
}
export const trim = (s, n = 200) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

export function groupLabels(json) {
  return (json?.grouping?.group_by || []).map((g) => String(g.label || g.name || g.column || '').toLowerCase()).filter(Boolean);
}
export const norm = (t) => String(t ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '');
export function verdict329(labels, picked) {
  const chosen = String(picked ?? '').replace(/^@picked:/, '');
  const want = norm(chosen);
  if (!want) return { ok: false, evidence: 'no chosen grouping recorded: the walk picked none and the build has no group_by setting' };
  return { ok: groupingMode(chosen) === 'all' ? !labels.length : labels.some((g) => norm(g) === want), evidence: `chosen "${chosen}", built App grouping [${labels.join(', ')}]` };
}
export function groupingMode(text) {
  const parts = String(text ?? '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
  if (parts.includes('custom')) return 'custom';
  if (parts.includes('all') && parts.length > 1) return 'mixed';
  return !parts.length || (parts.length === 1 && parts[0] === 'all') ? 'all' : 'columns';
}
export function groupBySetting(row) {
  let st = row?.asset_status;
  if (typeof st === 'string') { try { st = JSON.parse(st); } catch { st = null; } }
  const item = (Array.isArray(st?.settings) ? st.settings : []).find((x) => x && x.name === 'group_by' && x.source === 'widget');
  return item ? String(item.default ?? '') : null;
}
export function verdict199({ before, after, setting }) {
  const ok = before.length > 0 && after.length === 0 && setting != null && groupingMode(setting) === 'all';
  return { ok, evidence: `grouping before [${before.join(', ') || 'none'}], after [${after.join(', ') || 'none'}], build group_by setting "${setting ?? 'missing'}"` };
}
export function buildMark(body) {
  const l = body?.latest || null;
  return l ? { version: Number(l.spec_version || 0), run: String(l.implement_run_id || ''), status: String(l.status || '').toLowerCase(), at: String(l.updated_at || l.created_at || '') } : null;
}
export const WAIT_MIN = 60;
export const waitMs = (a) => (Number(a['wait-min']) || WAIT_MIN) * 60000;
export const BUILT = ['ready', 'ready_with_warnings'];
export function isNewBuild(before, after) {
  if (!after || !BUILT.includes(after.status)) return false;
  if (!before) return true;
  return after.version > before.version || (!!after.run && after.run !== before.run);
}
export const FAIL_GRACE_MS = 5 * 60000;
export function buildFailedFor(before, now, failedMs, graceMs = FAIL_GRACE_MS) {
  if (!now || !/fail|vibe_not_met/.test(now.status) || !(now.version > (before?.version ?? -1))) return false;
  return failedMs >= graceMs;
}
export async function groupingIdsAfterLoading(dlg, sleep, tries = 40) {
  for (let w = 0; w < tries && (wizardLoading(await dlg.innerText().catch(() => '')) || await dlg.locator('[data-scope-profile="loading"]').count()); w++) await sleep(3000);
  const g = dlg.locator('[data-grouping-choice]');
  return await g.count() ? g.evaluateAll((rows) => rows.map((r) => ({ id: r.dataset.groupingChoice, rec: r.hasAttribute('data-recommended') || !!r.querySelector('[data-recommended]') }))) : [];
}
export function pickGrouping(ids, asked) {
  return (asked && ids.find((x) => x.id === asked)) || ids.find((x) => x.id !== 'all' && !x.rec && !x.id.includes(','));
}
export function useCaseTitle(labels, actions = []) {
  const titles = (labels || []).map((l) => String(l || '').replace(/^Select /, ''));
  const open = titles.filter((t, i) => t && t !== 'all' && /^Build MVP$/i.test(String(actions[i] || '').trim()));
  return open[0] || titles.find((t) => t && t !== 'all') || '';
}
export function buildStarter(names) {
  return (names || []).some((n) => /^(Re)?build MVP/i.test(String(n).trim())) ? 'row' : 'detail';
}
export function findUseCase(list, title) {
  const want = norm(title);
  return want ? (list || []).find((x) => norm(storedNameOfUseCase(x)) === want || [x.name, x.Name, x.title, x.use_case_name].some((v) => v && norm(v) === want)) : undefined;
}
export async function filtersOfApp(url, useCaseId = '') {
  const base = String(url).replace(/#.*$/, '').replace(/\/$/, '');
  const page = builtPage((await appGet(base, '/api/app')).json, useCaseId);
  return appGet(base, `/api/filters?page=${encodeURIComponent(page)}`);
}
export function builtPage(app, useCaseId) {
  const pages = app?.pages || [];
  return String((pages.find((p) => norm(p.use_case_id) === norm(useCaseId)) || pages[0] || {}).id || '');
}
export async function appPage(context, useCaseId = '') {
  const id = builtPage(await context.request.get(`${APP}/api/app`).then((r) => r.json()).catch(() => null), useCaseId);
  if (!id) throw new Error('the built App lists no page at /api/app');
  return id;
}
export async function walkAppPages(page, href, ids, shell) {
  const out = [];
  for (const id of ids) {
    const apis = [];
    const on = (r) => { if (/\/api\//.test(r.url())) apis.push(r.status()); };
    page.on('response', on);
    await page.goto(`${href}/#/${encodeURIComponent(id)}`, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => null);
    await settle(page, 6000);
    page.off('response', on);
    const seen = await page.evaluate(() => {
      const root = document.querySelector('main') || document.body;
      const rows = root.querySelectorAll('table tbody tr, [role=row], [role=listitem], svg, canvas, [data-kpi]').length;
      return { chars: root.innerText.replace(/\s+/g, ' ').trim().length, rows, alerts: [...document.querySelectorAll('[role=alert]')].map((e) => e.innerText), text: root.innerText };
    }).catch(() => ({ chars: 0, rows: 0, alerts: [], text: '' }));
    const bad = seen.text.match(/Something went wrong|Could not load|Couldn't load|Failed to load|The request failed|Internal Server Error|Traceback/i);
    out.push({ id, status: Math.max(shell, ...apis.filter((s) => s >= 400)), dataChars: seen.rows ? seen.chars : 0, errors: [...seen.alerts, ...(bad ? [bad[0]] : [])].map((t) => trim(t, 80)) });
  }
  return out;
}
export function repairLine(text) {
  const m = String(text).match(/Built on attempt \d+(?: of \d+)?[^\n.]*\. What (?:go\/inspire|Inspire) fixed: [^\n]+|[^\n]*a repair tried to change it[^\n]*/i);
  return m ? trim(m[0], 240) : '';
}
export function faultBody(postData) {
  const body = JSON.parse(postData || '{}');
  return JSON.stringify({ ...body, spec: { ...body.spec, test_fault: true } });
}
export function verdict331(text, labels, chosen) {
  const line = repairLine(text);
  const fixed = trim(line.match(/fixed: (.+)$/i)?.[1] || '', 200);
  if (!line) return { state: 'NOT-TRIGGERED', evidence: 'no "Built on attempt N. What go/inspire fixed" line or repair refusal on the build page' };
  const kept = labels.length > 0 && verdict329(labels, chosen).ok;
  return { state: kept && fixed ? 'PROVEN' : 'FAIL', evidence: `${line}; fixed "${fixed}"; ${verdict329(labels, chosen).evidence}` };
}


export async function run(argv = process.argv.slice(2)) {
  const a = args(argv);
  a.session = await findSession(a);
  if (!a.session) throw new Error('no session with use cases found; pass --session');
  const phase = a.phase || 'build';
  const res = results(a.out, { walk: 'mvp-build', session: a.session, phase });
  const lines = [];
  const rowLine = (req, state, ev) => { lines.push(`ROW ${req} ${state} ${trim(ev, 300)}`); writeFileSync(`${a.out}/rows.txt`, lines.join('\n') + '\n'); };
  const browser = await launch();
  const { page, log } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
  const dlg = page.locator('[role=dialog]:visible').last();
  const shot = (name) => page.screenshot({ path: `${a.out}/shots/${name}.png` }).catch(() => {});
  const m0 = mark(log);
  let chosen = a.grouping || '';
  const buildUrl = `${APP}/#/review/${a.session}`;
  const ucRow = () => page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${a.uc}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Build MVP|Open MVP|Building|Rebuild MVP/ }) }).last();

  let dbq = '';
  async function useCaseQuery() {
    const d = (await appGet(APP, '/api/defaults')).json || {};
    const q = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}&session_id=${encodeURIComponent(a.session)}`;
    const u = (await appGet(APP, `/api/inspire/usecases?${q}`)).json;
    const hit = findUseCase(useCaseList(u), a.uc);
    if (!hit) throw new Error(`use case "${a.uc}" not found in session ${a.session}`);
    ucId = String(hit.id || hit.use_case_id);
    return `${q}&use_case_id=${encodeURIComponent(ucId)}`;
  }
  const status = async () => (await appGet(APP, `/api/inspire/implement/status?${dbq}`)).json || {};
  async function waitNewBuild(before) {
    const t0 = Date.now(); const limit = waitMs(a); let failedAt = 0;
    while (Date.now() - t0 < limit) {
      const body = await status(); const now = buildMark(body);
      if (isNewBuild(before, now) && (!a.run || now.run === String(a.run))) return body;
      const failing = !!now && /fail|vibe_not_met/.test(now.status) && now.version > (before?.version ?? -1);
      failedAt = failing ? (failedAt || Date.now()) : 0;
      if (buildFailedFor(before, now, failedAt ? Date.now() - failedAt : 0)) return null;
      await new Promise((r) => setTimeout(r, 60000));
    }
    return null;
  }
  let ucId = '';
  const filtersOf = (url) => (url ? filtersOfApp(url, ucId) : { status: 0, json: null });
  async function builtApp() {
    await ucRow().getByRole('button', { name: /Open MVP/ }).first().click(); await settle(page, 4000);
    await page.waitForFunction(() => !document.querySelector('[role=status], .animate-spin'), null, { timeout: 90000 }).catch(() => {});
    await settle(page, 4000);
    const href = await page.locator('a:has-text("Open App")').first().getAttribute('href').catch(() => '');
    const body = (await page.locator('body').innerText().catch(() => '')).replace(/\n+/g, ' / ');
    return { href: String(href || '').replace(/#.*$/, '').replace(/\/$/, ''), body };
  }

  try {
    await page.goto(buildUrl, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    const picks = page.locator('input[data-use-case-select]');
    await picks.first().waitFor({ state: 'visible', timeout: 60000 });
    if (!a.uc) {
      const cards = await picks.evaluateAll((els) => els.map((e) => {
        let n = e; let act = '';
        for (let k = 0; k < 10 && n && !act; k++) { n = n.parentElement; act = [...(n?.querySelectorAll('button') || [])].map((b) => b.innerText.trim()).find((t) => /^(Build MVP|Open MVP|Rebuild MVP|Building)/.test(t)) || ''; }
        return { label: e.getAttribute('aria-label'), act };
      }));
      a.uc = useCaseTitle(cards.map((c) => c.label), cards.map((c) => c.act));
    }
    if (!a.uc) throw new Error(`no use case card in session ${a.session}`);
    dbq = await useCaseQuery();
    const prior = await status(); const before = phase === 'check' ? null : buildMark(prior);
    const beforeLabels = groupLabels((await filtersOf(prior.latest?.app_url)).json);
    if (phase === 'build') {
      if (a.fault) await page.route('**/api/inspire/implement/submit', (route) => route.continue({ postData: faultBody(route.request().postData()) }));
      const rowButtons = await ucRow().getByRole('button').evaluateAll((l) => l.map((b) => b.innerText.trim()));
      if (buildStarter(rowButtons) === 'row') await ucRow().getByRole('button', { name: /^(Re)?build MVP/i }).first().click();
      else await openBuildMvp(page, a.uc);
      await dlg.waitFor({ state: 'visible', timeout: 30000 });
      const start = dlg.getByRole('button', { name: /All Good, Build it Now/ });
      const steps = []; const selfOpened = []; const cleared = [];
      const clearOn = a['clear-details'] && a['clear-details'] !== '1' ? new RegExp(a['clear-details'], 'i') : null;
      const clearDetails = async (at) => {
        await page.locator('[data-use-case-details-open]').first().click();
        const d = page.locator('[data-use-case-drawer]').first(); await d.waitFor({ timeout: 20000 });
        for (const l of ['Goal sentence', 'Decision owner']) { await d.getByLabel(l).first().fill(''); cleared.push(`${l} "${await d.getByLabel(l).first().inputValue()}"${at ? ` on "${at}"` : ''}`); }
        await d.getByRole('button', { name: 'Close details' }).first().click(); await page.waitForTimeout(1500);
      };
      if (a['clear-details'] && !clearOn) await clearDetails('');
      for (let k = 0; k < 14 && (await closePermission(page), !(await start.count())); k++) {
        if (a['build-choice'] && await dlg.locator('[data-build-choice]').count()) { await dlg.locator(`[data-build-choice="${a['build-choice']}"] input`).first().check(); await page.waitForTimeout(1000); }
        if (a['new-app']) {
          const fresh = dlg.locator('[data-app-place="new"] input[type=radio]').first();
          if (await fresh.count() && !(await fresh.isChecked().catch(() => true))) { await fresh.check().catch(() => {}); await page.waitForTimeout(1500); }
          const card = dlg.locator(`[data-choice="app-policy"] [data-option-card="${a['new-app']}"]`).first();
          if (await card.count() && (await card.getAttribute('aria-checked')) !== 'true') { await card.click().catch(() => {}); await page.waitForTimeout(1000); }
        }
        const gone = dlg.getByText(/is not one go\/inspire built that you can open/);
        if (await gone.count()) await dlg.getByRole('radio', { name: /Create a new App/ }).first().check().catch(() => {});
        const ids = await groupingIdsAfterLoading(dlg, (ms) => page.waitForTimeout(ms));
        if (ids.length && !chosen.startsWith('@picked:')) {
          const pick = pickGrouping(ids, a.grouping);
          if (pick) { await dlg.locator(`[data-grouping-choice="${pick.id}"] input`).first().check(); chosen = `@picked:${pick.id}`; await page.waitForTimeout(1000); }
        }
        const n = dlg.getByRole('button', { name: /^Next/ });
        for (let w = 0; w < 60 && (await closePermission(page), await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
        if (!(await presentWithin(n, 30, async () => { await closePermission(page); await page.waitForTimeout(3000); }))) break;
        const at = (await dlg.locator('li[aria-current="step"]').first().innerText().catch(() => '')).replace(/^\d+\.\s*/, '').trim() || `step ${k + 1}`;
        if (clearOn && !cleared.length && clearOn.test(at)) await clearDetails(at);
        steps.push(at);
        await n.first().click(); await page.waitForTimeout(2500);
        const drawer = page.locator('[data-use-case-drawer]').first();
        if (await drawer.isVisible().catch(() => false)) {
          selfOpened.push(at);
          await shot('REQ-1640_drawer');
          const goal = drawer.getByLabel('Goal sentence').first();
          if (!(await goal.inputValue().catch(() => '')).trim()) await goal.fill(`Decide the next actions for ${a.uc} each week`);
          const owner = drawer.getByLabel('Decision owner').first();
          if (!(await owner.inputValue().catch(() => '')).trim()) await owner.fill('Operations lead');
          await drawer.getByRole('button', { name: 'Close details' }).first().click().catch(() => page.keyboard.press('Escape'));
          await page.waitForTimeout(1500);
        }
      }
      await closePermission(page);
      const free = dlg.getByRole('button', { name: /^Use .+-\d+$/ }).or(dlg.getByText(/^Use .+-\d+$/)).first();
      if (await free.count()) await free.click().catch(() => {});
      const reachedStart = await start.first().waitFor({ state: 'visible', timeout: 90000 }).then(() => true, () => false);
      const v1640 = verdict1640({ selfOpened, steps, reachedStart, cleared, choice: a['build-choice'] });
      rowLine('REQ-1640', v1640.ok ? 'PROVEN' : 'FAIL', `${v1640.evidence} shot=shots/${selfOpened.length ? 'REQ-1640_drawer' : 'REQ-329_wizard'}.png`);
      if (!reachedStart) throw new Error('the wizard never showed All Good, Build it Now');
      await shot('REQ-329_wizard');
      for (let w = 0; w < 20 && (await start.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      const blockedWhy = startBlockedReason({ disabled: await start.first().isDisabled().catch(() => false), alerts: await dlg.locator('[role=alert]').allInnerTexts().catch(() => []) });
      if (blockedWhy) throw Object.assign(new Error(blockedWhy), { blocked: true });
      await start.first().click(); await page.waitForTimeout(5000);
    } else if (phase === 'rebuild') {
      await page.goto(`${APP}/#/build/${a.session}/${encodeURIComponent(ucId)}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
      const d = await openFeaturesDialog(page);
      await d.locator('textarea').first().fill(GLOBAL_VIBE);
      await shot('REQ-1635_typed');
      const buttons = await d.locator('button:visible').allInnerTexts().catch(() => []);
      const posts = [];
      page.on('request', (r) => { if (r.method() === 'POST' && /\/api\/inspire\/implement\//.test(r.url())) posts.push({ url: r.url(), body: r.postData() || '' }); });
      await closePermission(page);
      await d.locator('[data-rebuild]').click(); await page.waitForTimeout(6000);
      await shot('REQ-199_vibe');
      const v1635 = verdict1635({ buttons, typed: GLOBAL_VIBE, posts });
      rowLine('REQ-1635', v1635.ok ? 'PROVEN' : 'FAIL', `${v1635.evidence} shot=shots/REQ-1635_typed.png`);
    }
    const done = await waitNewBuild(before);
    const req = phase !== 'rebuild' ? 'REQ-329' : 'REQ-199';
    const ui = done ? await (page.goto(buildUrl, { waitUntil: 'domcontentloaded' }).then(() => settle(page, 4000)).then(builtApp)).catch(() => ({ href: '', body: '' })) : { href: '', body: '' };
    const href = String(done?.latest?.app_url || ui.href || '').replace(/#.*$/, '').replace(/\/$/, ''); const body = ui.body;
    if (!done || !href) rowLine(req, 'FAIL', `no new finished build (before ${JSON.stringify(before)}, now ${JSON.stringify(buildMark(done || await status()))})${done ? ' with an App URL' : ''} in ${a['wait-min'] || WAIT_MIN} min`);
    else {
      const f = await filtersOf(href);
      const labels = groupLabels(f.json);
      if (phase === 'check' && !chosen) chosen = groupBySetting(done.latest);
      const v = phase !== 'rebuild' ? verdict329(labels, chosen) : verdict199({ before: beforeLabels, after: labels, setting: groupBySetting(done.latest) });
      await shot(`${req}_built`);
      rowLine(req, f.status === 200 && v.ok ? 'PROVEN' : 'FAIL', `HTTP ${f.status} build v${buildMark(done).version} ${v.evidence} shot=shots/${req}_built.png`);
      if (phase !== 'rebuild') {
        const v331 = verdict331(body, labels, chosen.replace(/^@picked:/, ''));
        rowLine('REQ-331', v331.state, v331.evidence);
        const ask = spawnSync('node', ['walkask330.mjs', '--mvp-url', href, '--out', a.out], { cwd: new URL('.', import.meta.url).pathname, encoding: 'utf8', timeout: 600000, env: process.env });
        const askLines = String(ask.stdout).split('\n').filter((l) => /REQ-330_/.test(l));
        const ids = ((await appGet(href, '/api/app')).json?.pages || []).map((p) => String(p.id));
        const walked = verdictAppWalk(await walkAppPages(page, href, ids, (await appGet(href, '/')).status));
        rowLine('ISSUE-MVP-APP-WALK', walked.state, walked.evidence);
        rowLine('REQ-330', ask.status === 0 ? 'PROVEN' : 'FAIL', `${askLines.join(' ; ')} shot=shots/REQ-330_desktop.png`);
      }
    }
  } catch (e) {
    await shot('failure');
    rowLine(phase !== 'rebuild' ? 'REQ-329' : 'REQ-199', 'FAIL', `${e.blocked ? 'the App refused to start the build: ' : 'harness: '}${String(e.message).split('\n')[0]}`);
  }
  Object.assign(res, { since: since(log, m0) }); res.save();
  await browser.close();
  process.exit(lines.some((l) => / FAIL /.test(l)) ? 1 : 0);
}

if (process.argv[1] && process.argv[1].endsWith('mvp_build.mjs')) run();
