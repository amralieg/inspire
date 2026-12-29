import { readFileSync } from 'node:fs';
import { a, APP, settle, session, reviewPage, useCase, trim } from './batchlib.mjs';
import { nextValueStep, openValue, mvpWizard, buildPage } from './nw7lib.mjs';

export const fileText = (name) => { try { return readFileSync(a[name], 'utf8'); } catch { return ''; } };
export const missingArgs = (names) => names.filter((n) => !a[n]).map((n) => `--${n}`);
export const needs = (names, why) => { const m = missingArgs(names); return m.length ? `pass ${m.join(' ')}: ${why}` : ''; };

export function watch(page, re) {
  const seen = [];
  page.on('response', (r) => {
    const u = new URL(r.url()); if (!re.test(u.pathname)) return;
    const e = { path: u.pathname, method: r.request().method(), status: r.status(), text: '', req: null };
    try { e.req = r.request().postDataJSON(); } catch { /* no json body */ }
    e.done = Promise.resolve(r.text()).then((t) => { e.text = t; }).catch(() => {});
    seen.push(e);
  });
  return seen;
}
export const drained = (seen) => Promise.all(seen.map((e) => e.done));
export const jsonOf = (e) => { try { return JSON.parse(e.text); } catch { return null; } };

const SOURCE_ONLY = /^(estimate|assumption|default|typical|industry|guess)$/i;
const ROUND_1M = /(?:^|[^\d.,])\$?\s?1(?:\.0+)?\s?M\b|\b1,000,000\b/;
export function citeProblems(chips, amounts = []) {
  const bad = [];
  if (!chips.length) bad.push('no value number exposes its inputs (no "How we got this number" part or Deep Value input found)');
  for (const t of chips) {
    const m = /\(([^()]*)\)\s*$/.exec(t.replace(/\s+/g, ' ').trim());
    if (!m || m[1].trim().length < 3 || SOURCE_ONLY.test(m[1].trim())) bad.push(`"${trim(t, 70)}" cites no data (table, column or count)`);
  }
  if (!chips.length && amounts.some((x) => ROUND_1M.test(x))) bad.push('a round 1M figure is shown with nothing explaining it');
  return bad;
}
export async function howChips(page) {
  const open = page.locator('button[aria-expanded="false"]:has-text("How we got this number")');
  for (let i = 0; i < 40 && (await open.count()); i++) { await open.first().click(); await settle(page, 400); }
  const chips = await page.locator('[data-how-part] [data-chip], [data-deep-value] li').evaluateAll((l) => l.map((e) => e.textContent));
  const amounts = await page.locator('[data-value-amount]').evaluateAll((l) => l.map((e) => e.textContent));
  return { chips, amounts };
}
export async function valueCitations(page) {
  const all = { chips: [], amounts: [] };
  const take = async () => { const r = await howChips(page); all.chips.push(...r.chips); all.amounts.push(...r.amounts); };
  if (!(await reviewPage(page))) return { why: 'no --session (a finished Discover run)' };
  await take();
  const o = await openValue(page); if (o.why) return { why: o.why };
  for (let i = 0; i < 8; i++) { await take(); if (!(await nextValueStep(page))) break; }
  return { ...all, chips: [...new Set(all.chips.map((t) => t.replace(/\s+/g, ' ').trim()))] };
}

const CAP = /Inline byte limit exceeded|26214400/;
const BIG_ROUTES = /\/api\/(inspire\/usecases|grouping\/profile|inspire\/implement\/(context|history|columns))$/;
export function countRows(e) { const j = jsonOf(e); const l = Array.isArray(j) ? j : Object.values(j || {}).find(Array.isArray); return l ? l.length : 0; }
export function bigProblems(seen, texts, expected) {
  const bad = [];
  const ok = (re) => seen.filter((e) => re.test(e.path) && e.status === 200);
  const list = ok(/inspire\/usecases$/);
  if (!list.length) bad.push('Review never read /api/inspire/usecases (200)');
  else if (Math.max(...list.map(countRows)) < expected) bad.push(`the run lists ${Math.max(...list.map(countRows))} use cases, not ${expected}`);
  if (!ok(/grouping\/profile$/).length) bad.push('Value Kinds of value never read /api/grouping/profile (200): Data groups read not reached');
  for (const r of ['context', 'history']) if (!ok(new RegExp(`implement/${r}$`)).length) bad.push(`MVP wizard How to build never read /api/inspire/implement/${r} (200)`);
  for (const e of seen) { if (e.status >= 400) bad.push(`${e.status} ${e.path}`); if (CAP.test(e.text)) bad.push(`${e.path} answered the inline byte limit`); }
  for (const [screen, t] of Object.entries(texts)) { if (CAP.test(t.text)) bad.push(`${screen} shows the inline byte limit`); if (!t.reached) bad.push(`${screen} was not reached`); }
  return bad;
}
export async function bigWalk(page) {
  const seen = watch(page, BIG_ROUTES); const texts = {};
  const text = () => page.locator('body').innerText().then((t) => t.replace(/\s+/g, ' '));
  const review = await reviewPage(page); await settle(page, 4000);
  texts['Review'] = { reached: review, text: await text() };
  const bp = await buildPage(page); await settle(page, 4000);
  texts['Review next use cases'] = { reached: !!bp && (await page.locator('[data-build-next-step]').count()) > 0 && !(await page.locator('[data-build-next-error]').count()), text: await text() };
  await reviewPage(page); const o = await openValue(page);
  if (!o.why) for (let i = 0; i < 10 && !seen.some((e) => /grouping\/profile$/.test(e.path)); i++) { await settle(page, 3000); if (!(await nextValueStep(page))) break; }
  texts['Value Kinds of value'] = { reached: !o.why && seen.some((e) => /grouping\/profile$/.test(e.path)), text: await text() };
  await mvpWizard(page); const how = page.locator('[data-step-go="how"]'); if (await how.count()) { await how.first().click(); await settle(page, 5000); }
  texts['MVP wizard How to build'] = { reached: (await how.count()) > 0 && !(await page.locator('[data-wizard-load-error]').count()), text: await text() };
  await drained(seen);
  return bigProblems(seen, texts, Number(a['use-cases'] || 529));
}

const ASSET = /\.(zip|ttf|otf|woff2?|whl)$/i;
export const parseListing = (t) => String(t).split('\n').map((l) => /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(.+?)\s*$/.exec(l)).filter(Boolean).map((m) => ({ inode: m[1], links: +m[2], size: +m[3], path: m[4] }));
export function assetProblems(listing, cache) {
  const rows = parseListing(listing); const bad = [];
  const under = (r) => r.path.startsWith(cache.replace(/\/?$/, '/'));
  const shared = rows.filter(under); const work = rows.filter((r) => !under(r));
  const sharedAssets = shared.filter((r) => ASSET.test(r.path)); const inodes = new Set(sharedAssets.map((r) => r.inode));
  if (!work.length) bad.push('the listing holds no work-folder file');
  if (!sharedAssets.length) bad.push(`the shared location ${cache} holds no asset: nothing was fetched from it`);
  for (const r of work.filter((x) => ASSET.test(x.path) && !inodes.has(x.inode))) bad.push(`${r.path} is a local copy (${r.size} bytes), not the shared file`);
  return bad;
}

const WRITE = /^\s*(?:insert\s+(?:into|overwrite)(?:\s+table)?|merge\s+into|update|delete\s+from|truncate\s+table|drop\s+(?:table|view|schema)(?:\s+if\s+exists)?|alter\s+(?:table|view)|create\s+(?:or\s+replace\s+)?(?:table|view|schema)(?:\s+if\s+not\s+exists)?)\s+([`\w.\-]+)/i;
const norm = (s) => String(s).replace(/`/g, '').toLowerCase();
export function aud03Problems({ history, tables, inspireDb, policied, unreadable, deployerCatalog, text, hasRequest }) {
  const bad = []; const db = norm(inspireDb).replace(/\.?$/, '.'); const mine = tables.map(norm);
  const writes = history.map((h) => ({ h, m: WRITE.exec(String(h.statement)) })).filter((x) => x.m);
  for (const { m } of writes) { const t = norm(m[1]); if (mine.includes(t) || !t.startsWith(db)) bad.push(`write to ${t}, outside the Inspire database ${inspireDb}`); }
  const reads = history.map((h) => norm(h.statement));
  if (!reads.some((s) => s.includes(norm(policied)))) bad.push(`the RLS/CLS table ${policied} was never read: scenario not exercised`);
  if (!reads.some((s) => s.includes(`${norm(deployerCatalog)}.`))) bad.push(`catalog ${deployerCatalog} was never read: scenario not exercised`);
  if (!writes.some(({ m }) => norm(m[1]).startsWith(db))) bad.push('no Inspire-table write found: the run did its work nowhere');
  if (!String(text).includes(unreadable)) bad.push(`the inaccessible table ${unreadable} is not named: silent empty`);
  else if (!hasRequest && !/cannot read|could not read|no access|not readable|don't have access/i.test(text)) bad.push(`${unreadable} is named with neither Request Access nor a reason`);
  return bad;
}

export function scanProblems({ check, dialogBefore, dialogText, dialogAfter, text }) {
  const bad = [];
  if (!check) return ['/api/run/check never fired at load: permissions are not scanned up front'];
  if (check.status !== 200) bad.push(`/api/run/check answered ${check.status}`);
  const perms = check.permissions || [];
  if (!perms.length) return [...bad, 'the load scan found no missing grant: nothing to show up front (revoke one grant, then re-run)'];
  if (!dialogBefore) bad.push('a grant is missing but no Permission Required card shows before any click');
  for (const s of perms.flatMap((p) => p.statements || [])) { const m = /\bON\s+(?:\w+\s+)?`?([\w.\-]+)`?/i.exec(s); const n = m ? m[1] : s; if (!String(dialogText).toLowerCase().includes(n.toLowerCase())) bad.push(`the card does not name ${n}`); }
  if (dialogAfter && !dialogBefore) bad.push('the permission card first appeared mid-flow');
  if (/oops|something went wrong/i.test(text)) bad.push('an oops error shows mid-flow');
  return bad;
}
export async function loadScan(page) {
  const seen = watch(page, /\/api\/run\/check$/);
  await page.goto(`${APP}/#/runs`, { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 20 && !seen.some((e) => e.status); i++) await settle(page, 3000);
  await drained(seen);
  const dlg = page.locator('[data-permission-dialog]');
  const dialogBefore = (await dlg.count()) > 0; const dialogText = dialogBefore ? await dlg.first().textContent() : '';
  const fromLoad = seen.length;
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 3000);
  await page.getByLabel('Business Name', { exact: true }).fill(a.business || 'Live walk').catch(() => {}); await settle(page, 3000); await drained(seen);
  const first = seen[0]; const j = first ? jsonOf(first) : null;
  return { fromLoad, problems: scanProblems({ check: first ? { status: first.status, permissions: Array.isArray(j?.permissions) ? j.permissions : [] } : null, dialogBefore, dialogText, dialogAfter: (await dlg.count()) > 0, text: await page.locator('body').innerText() }) };
}

export async function withToken(tok, fn) {
  const keep = { t: process.env.WALK_TOKEN, f: process.env.WALK_TOKEN_FILE };
  process.env.WALK_TOKEN = tok; delete process.env.WALK_TOKEN_FILE;
  try { return await fn(); } finally { process.env.WALK_TOKEN = keep.t; if (keep.f !== undefined) process.env.WALK_TOKEN_FILE = keep.f; }
}
const call = async (path, tok, body) => { const r = await fetch(`${APP}${path}`, { method: 'POST', headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* not json */ } return { status: r.status, json: j }; };
export function aud06Problems(rows) {
  const bad = [];
  for (const r of rows) {
    if (r.check.status !== 200) bad.push(`${r.who}: /api/run/check ${r.check.status}`);
    if (r.rerun.status !== 200 || !r.rerun.run_id) bad.push(`${r.who}: run did not start (${r.rerun.status})`);
    if (!r.openApp) bad.push(`${r.who}: build page has no Open App link`);
    if (/oops|something went wrong|failed/i.test(r.text)) bad.push(`${r.who}: a failure shows on the page`);
    if (r.dialog !== (r.perms.length > 0)) bad.push(`${r.who}: permission card ${r.dialog ? 'shown' : 'absent'} but ${r.perms.length} grants missing`);
    if (/\bMANAGE\b/i.test(r.dialogText)) bad.push(`${r.who}: the card asks for MANAGE`);
  }
  return bad;
}
export async function threeUsers(page, uc) {
  const sid = await session(); const d = (await (await fetch(`${APP}/api/defaults`, { headers: { Authorization: `Bearer ${process.env.WALK_TOKEN}` } })).json()) || {};
  const qs = new URLSearchParams({ inspire_database: a.database || d.inspireDatabase || '', warehouse_id: a.warehouse || d.warehouseId || '', session_id: sid, use_case_id: uc }).toString();
  const rows = [];
  for (const [who, tok] of [['A', process.env.WALK_TOKEN], ['B', a['token-b']], ['C', a['token-c']]]) {
    rows.push(await withToken(tok, async () => {
      const check = await call('/api/run/check', tok, { params: {} }); const perms = Array.isArray(check.json?.permissions) ? check.json.permissions : [];
      await reviewPage(page); const dlg = page.locator('[data-permission-dialog]'); const dialog = (await dlg.count()) > 0;
      const dialogText = dialog ? await dlg.first().textContent() : '';
      await buildPage(page); const openApp = (await page.locator('a:has-text("Open App")').count()) > 0;
      const text = await page.locator('body').innerText();
      const rr = await call(`/api/inspire/implement/rerun?${qs}`, tok, { overrides: {} });
      return { who, check: { status: check.status }, perms, dialog, dialogText, openApp, text, rerun: { status: rr.status, run_id: rr.json?.run_id } };
    }));
  }
  return aud06Problems(rows);
}

const FIRED = /\[APP-SELF-FIX FIRED\]\s+(\S+)\s+([^/\s]+)\/(\S+?):\s+(.+)$/gm;
export const firedOf = (log) => [...String(log).matchAll(FIRED)].map((m) => ({ code: m[1], page: m[2], dataset: m[3], error: m[4].trim() }));
export function healProblems(fired, loads) {
  const bad = [];
  if (!fired.length) return ['the App log holds no [APP-SELF-FIX FIRED] line: the runtime never asked the AI'];
  for (const f of fired) {
    if (f.error.length < 8) bad.push(`${f.page}/${f.dataset}: the logged error is empty`);
    const got = loads.filter((l) => l.page === f.page && l.status === 200);
    if (!got.length) { bad.push(`${f.page}: no page read answered 200 after the failure`); continue; }
    const last = got[got.length - 1];
    const stuck = Object.keys(last.errors || {}).filter((k) => /^(kpi|chart|table):/.test(k));
    if (stuck.length) bad.push(`${f.page}: still failing after the heal (${stuck.join(',')})`);
    if (!got.some((l) => Object.keys(l.fixed || {}).length)) bad.push(`${f.page}: no tile reported fixed by the runtime`);
  }
  return bad;
}
export async function healLoads(page, fired, openAt) {
  const seen = watch(page, /\/api\/page$/);
  for (const p of new Set(fired.map((f) => f.page))) await openAt(`#/${p}`);
  await settle(page, 8000); await drained(seen);
  return seen.map((e) => { const j = jsonOf(e) || {}; return { page: e.req?.page, status: e.status, errors: j.errors, fixed: j.fixed }; });
}

const runName = (b) => String(b).replace(/^\s*\d+\.\s*/, '').split(' / ')[0].trim();
export function planProblems({ domains, runs }) {
  const bad = []; const seen = new Set(runs.map((r) => runName(r.name)));
  for (const d of domains) if (!seen.has(d)) bad.push(`domain ${d} has no run`);
  for (const n of seen) if (!domains.includes(n)) bad.push(`run for ${n}, which is no domain of the plan`);
  if (!runs.every((r) => r.selected)) bad.push('not every run is selected by default');
  const nums = runs.map((r) => (r.signal ? Number(/-?\d[\d,.]*/.exec(r.signal)?.[0].replace(/,/g, '')) : NaN));
  if (runs.length > 1 && nums.every(Number.isNaN)) bad.push('no run shows its alignment signal, so best-aligned-first cannot be read from the page');
  else for (let i = 1; i < nums.length; i++) if (nums[i] > nums[i - 1]) bad.push(`run ${i + 1} (${nums[i]}) is better aligned than run ${i} (${nums[i - 1]})`);
  if (runs.length > 3) { const top = runs.map((r, i) => (r.top ? i : -1)).filter((i) => i >= 0); if (top.join() !== '0,1,2') bad.push(`"Top domain: start here" is on rows ${top.map((i) => i + 1).join(',') || 'none'}, not the first 3`); }
  return bad;
}
export const tabCounts = async (page) => { const g = async (id) => Number(/\((\d+)\)/.exec(await page.locator(`[data-runs-tab=${id}]`).first().innerText().catch(() => ''))?.[1] ?? NaN); return { active: await g('active'), deferred: await g('deferred') }; };
export function tabProblems(before, after, total, deferredRows) {
  const bad = [];
  if ([before.active, before.deferred, after.active, after.deferred].some(Number.isNaN)) return ['the Runs page shows no Active (n) and Deferred (n) tabs'];
  if (after.active - before.active !== 1) bad.push(`Active went ${before.active} to ${after.active}, not +1`);
  if (after.deferred - before.deferred !== total - 1) bad.push(`Deferred went ${before.deferred} to ${after.deferred}, not +${total - 1}`);
  if (deferredRows !== after.deferred) bad.push(`the Deferred tab lists ${deferredRows} runs, not ${after.deferred}`);
  return bad;
}
export { useCase };
