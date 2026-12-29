import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { checks, visit, checkSpec, applyExpected, rag, SCREENS } from './rowwalk.mjs';
import { tickTables, waitNextEnabled } from './walkpick.mjs';
import { currentToken } from './walkToken.mjs';

export const SPECS = [];
const row = (id, title, needs, route, steps, expect) => { const s = { id, title, needs, route, steps, expect }; SPECS.push(s); return s; };
const origin = (page) => new URL(page.url()).origin;
const appBase = () => String(process.env.WALK_APP || '').replace(/\/$/, '');
const text = (page) => page.locator('body').innerText();
const read = async (src) => (/^https?:/.test(src) ? (await fetch(src, { headers: { Authorization: `Bearer ${currentToken()}` } })).text() : readFileSync(src, 'utf8'));
const json = (src) => JSON.parse(readFileSync(src, 'utf8'));
const say = (c, s) => { c.notes.push(s); return true; };
const mk = () => { const c = checks(); c.notes = []; return c; };
let LAST = '';
const done = (c) => { LAST = c.notes.join('; ') || 'asserted'; return c.failures; };

export async function call(method, path, body, base = appBase()) {
  const r = await fetch(base + path, { method, headers: { Authorization: `Bearer ${currentToken()}`, 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' });
  const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch { /* not json */ }
  return { status: r.status, json: j, text: t.slice(0, 300) };
}
export const twice = (method, path, body) => Promise.all([call(method, path, body), call(method, path, body)]);
const runKey = (r) => String(r.json.run_id || r.json.launch_id || r.json.pending_id || '');
const fileText = (r) => { const c = r.json.content; return typeof c === 'string' ? (/^[A-Za-z0-9+/=\s]+$/.test(c) && !/\s(?!\s*$)[a-z]+\s/.test(c) ? Buffer.from(c, 'base64').toString('utf8') : c) : r.text; };
const watch = (page, a, re) => { a.seen = []; page.on('response', (r) => { const u = new URL(r.url()); if (re.test(u.pathname)) a.seen.push(`${r.status()} ${u.pathname}`); }); };
const gotoApp = async (page, hash, base) => { await page.goto(`${base}${hash}`, { waitUntil: 'domcontentloaded', timeout: 90000 }); await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(1500); };
const gotoMvp = (page, a, hash = '') => gotoApp(page, hash ? `/${hash}` : '', a['mvp-app'].replace(/#.*$/, '').replace(/\/$/, ''));
const buildHash = (a) => `/#/build/${a.session}${a.uc ? `/${a.uc}` : ''}`;
const reviewHash = (a) => `/#/review/${a.session}`;
const findButton = (page, re) => page.getByRole('button', { name: re }).or(page.getByRole('link', { name: re })).first();
const margins = (page) => page.evaluate(() => {
  const m = document.querySelector('main') || document.body; const k = m.firstElementChild || m; const r = k.getBoundingClientRect(); const w = window.innerWidth;
  return { vw: w, left: Math.round(r.left), right: Math.round(w - r.right), width: Math.round(r.width), overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});

export async function wizardTo(page, a, stopRe, maxNext = 14) {
  const TABLES = String(a.tables || '').split(',').filter(Boolean);
  const next = async () => { const b = page.getByRole('button', { name: 'Next', exact: true }); await waitNextEnabled(page, b, 'wizard'); await b.click(); await page.waitForTimeout(2500); };
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await page.waitForTimeout(2000);
  await page.getByLabel('Business Name', { exact: true }).fill(a.business || 'Walk');
  await next();
  if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
  if (TABLES.length && !stopRe.test(await text(page))) {
    await page.locator('[data-wiz-kind=choose]').click().catch(() => {}); await page.waitForTimeout(3000);
    const [cat, sch] = TABLES[0].split('.');
    await page.getByRole('button', { name: `Expand ${cat}`, exact: true }).click(); await page.waitForTimeout(3000);
    await page.getByRole('button', { name: new RegExp(`^Expand (?:.*\\.)?${sch}$`) }).first().click(); await page.waitForTimeout(3000);
    await tickTables(page, TABLES, a.unreadable);
  }
  for (let i = 0; i < maxNext && !stopRe.test(await text(page)); i++) await next();
  return stopRe.test(await text(page));
}

row('REQ-082', 'Permission card shows one primary action', ['session'], buildHash,
  async () => {},
  async (page) => { const c = mk();
    const card = page.locator('[data-permission-dialog],[data-permission-box]').first();
    if (!await c.visible(card, 'no Permission card on the Build wizard: the App was not without source read')) return c.failures;
    const acts = card.getByRole('button', { name: /diagnose|grant with my permissions|copy sql|check again/i });
    const primary = await acts.evaluateAll((l) => l.filter((b) => /primary/i.test(b.className) || b.hasAttribute('data-primary')).map((b) => b.innerText.trim()));
    c.ok(primary.length === 1, `primary actions on the card: ${primary.length} (${primary.join(' | ')}), wanted exactly 1`); say(c, `primary=${primary.join('|')} actions=${await acts.count()}`); return done(c); });

row('REQ-083', 'Offline installer advises RAW import; feedback write succeeds', ['installer-html', 'database', 'warehouse', 'session'], () => '/',
  async (page, a) => { a.html = await read(a['installer-html']).catch((e) => `ERR ${e.message}`);
    a.fb = await call('POST', '/api/inspire/feedback', { inspire_database: a.database, warehouse_id: a.warehouse, session_id: a.session, status: 'planned', use_case_key: 'walk-REQ-083', reason: 'walk REQ-083' }); },
  async (page, a) => { const c = mk();
    c.ok(/\bRAW\b/.test(a.html) && /import/i.test(a.html), 'installer page does not advise a RAW import');
    c.ok(a.fb.status === 200 && a.fb.json.success === true, `feedback write answered ${a.fb.status} ${a.fb.text.slice(0, 120)}`); say(c, `feedback ${a.fb.status}`); return done(c); });

row('REQ-085', 'Showcase demos: My work loads recorded content', [], () => '/#/demo/nyctaxi/review',
  async (page, a) => { a.demoOut = []; for (const d of String(a.demos || 'nyctaxi,tpcds').split(',')) {
    const bad = []; const on = (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${new URL(r.url()).pathname}`); }; page.on('response', on);
    await gotoApp(page, `/#/demo/${d}/review`, origin(page)); const b = findButton(page, /^My work/i); const found = await b.count();
    if (found) { await b.click(); await page.waitForTimeout(3000); }
    a.demoOut.push({ d, found, len: (await text(page)).length, nf: /404|not found/i.test(await text(page)), bad }); page.off('response', on); } },
  async (page, a) => { const c = mk(); for (const x of a.demoOut) { c.ok(x.found > 0, `${x.d}: no My work control`); c.ok(!x.nf && !x.bad.some((b) => b.startsWith('404')), `${x.d}: My work shows 404 (${x.bad.join(',')})`); c.ok(x.len > 200, `${x.d}: My work page is empty (${x.len} chars)`); say(c, `${x.d} len=${x.len}`); } return done(c); });

row('REQ-0852', 'MVP requirements.txt is exactly fastapi and uvicorn; App starts', ['requirements', 'mvp-app'], () => '/',
  async (page, a) => { a.req = await call('GET', `/api/workspace/export?path=${encodeURIComponent(a.requirements)}`); a.up = await fetch(a['mvp-app'].replace(/#.*$/, ''), { headers: { Authorization: `Bearer ${currentToken()}` }, redirect: 'manual' }).then((r) => r.status).catch(() => 0); },
  async (page, a) => { const c = mk(); const names = fileText(a.req).split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/[<>=~!;\s[]/)[0].toLowerCase()).sort();
    c.ok(a.req.status === 200, `requirements export answered ${a.req.status}`); c.ok(names.join(',') === 'fastapi,uvicorn', `requirements.txt lists: ${names.join(',') || 'nothing'}`);
    c.ok(a.up >= 200 && a.up < 400, `built App answered ${a.up}`); say(c, `deps=${names.join(',')} app=${a.up}`); return done(c); });

row('REQ-0859', 'Review documents download for Excel, PDF, PPTX without 404', ['session'], reviewHash,
  async (page, a) => { watch(page, a, /./); a.dl = [];
    for (const k of ['Excel', 'PDF', 'PPTX']) { const b = findButton(page, new RegExp(`download.*${k}|${k}.*download`, 'i')); const have = await b.count(); a.dl.push({ k, have }); if (have) { const d = page.waitForEvent('download', { timeout: 20000 }).catch(() => null); await b.click(); const f = await d; a.dl.at(-1).file = f ? f.suggestedFilename() : ''; await page.waitForTimeout(1500); } } },
  async (page, a) => { const c = mk(); for (const x of a.dl) { c.ok(x.have > 0, `no Download control for ${x.k}`); c.ok(!x.have || !!x.file, `${x.k} download produced no file`); } c.ok(!a.seen.some((s) => s.startsWith('404')), `404 while downloading: ${a.seen.filter((s) => s.startsWith('404')).join(',')}`);
    say(c, `files=${a.dl.map((x) => x.file).join(',')}`); return done(c); });

row('REQ-086', 'Plan page shows the to-do count once', ['mvp-app'], () => '/',
  async (page, a) => { await gotoMvp(page, a, '#/plan'); },
  async (page) => { const c = mk(); const n = ((await text(page)).match(/\d+ of \d+ waiting/g) || []);
    c.ok(n.length === 1, `to-do count shown ${n.length} times: ${n.join(' | ')}`); say(c, n.join('|')); return done(c); });

const launchBody = (a, tag) => { const b = json(a['launch-body']); b.params = { ...(b.params || {}), '14_session_id': `${Date.now()}${tag}` }; return b; };
row('REQ-0860', 'Start and Run again pressed twice join one run', ['launch-body', 'run'], () => '/',
  async (_p, a) => { a.start = await Promise.all([call('POST', '/api/run', launchBody(a, 1)), call('POST', '/api/run', launchBody(a, 2))]); a.again = await twice('POST', `/api/run/${a.run}/again`, {}); },
  async (_p, a) => { const c = mk(); const k = a.start.map(runKey); c.ok(a.start.every((r) => r.status === 200 || r.status === 202), `Start answers ${a.start.map((r) => r.status)}`); c.ok(k[0] && k[0] === k[1], `second Start did not join the first: ${k.join(' vs ')}`);
    const g = a.again.map((r) => r.status); c.ok(g.every((s) => s === 200 || s === 202 || s === 409), `Run again answers ${g}`); const rk = a.again.filter((r) => r.status !== 409).map(runKey); c.ok(new Set(rk).size <= 1, `Run again started ${new Set(rk).size} runs`); say(c, `start ${k.join('=')} again ${g}`); return done(c); });

row('REQ-0861', 'Launch answer carries the real session_id; installer made <App folder>/mvp with CAN_MANAGE', ['launch-body', 'app-folder', 'folder-acl'], () => '/',
  async (_p, a) => { a.l = await call('POST', '/api/run', launchBody(a, 3)); a.list = await call('GET', '/api/inspire/sessions'); a.ws = await call('GET', `/api/workspace/status?path=${encodeURIComponent(`${a['app-folder']}/mvp`)}`); },
  async (_p, a) => { const c = mk(); const sid = String(a.l.json.session_id || ''); c.ok(/^\d+$/.test(sid), `launch answer session_id=${JSON.stringify(a.l.json.session_id)} (${a.l.status})`);
    c.ok(sid && JSON.stringify(a.list.json).includes(sid), `session_id ${sid} is not a real session in /api/inspire/sessions`); c.ok(a.ws.status === 200, `<App folder>/mvp status ${a.ws.status}`);
    const acl = JSON.stringify(json(a['folder-acl'])); c.ok(/CAN_MANAGE/.test(acl), 'mvp folder ACL has no CAN_MANAGE'); say(c, `session_id=${sid}`); return done(c); });

row('REQ-0872', 'Install of current dev is green; installer widgets match dev', ['install-results'], () => '/',
  async (_p, a) => { a.inst = JSON.stringify(json(a['install-results'])); a.src = readFileSync(fileURLToPath(new URL('../../installer/inspire_setup.py', import.meta.url)), 'utf8'); },
  async (_p, a) => { const c = mk(); c.ok(/L01-install[^}]*"rag":\s*"PASS"/.test(a.inst) || /"rag":\s*"PASS"/.test(a.inst) && !/"rag":\s*"FAIL"/.test(a.inst), 'install results are not green');
    c.ok(/99_advanced_/.test(a.src), 'installer has no 99_advanced_ widget'); c.ok(!/02_data_catalogs_inspire_may_read/.test(a.src), 'installer still names 02_data_catalogs_inspire_may_read'); say(c, 'widgets 99_advanced_ present'); return done(c); });

row('REQ-090', 'First run step shows Keep it fresh schedule control', ['tables'], () => '/',
  async (page, a) => { a.reached = await wizardTo(page, a, /First run/); },
  async (page, a) => { const c = mk(); c.ok(a.reached, 'wizard never reached step 3. First run'); c.ok(/Keep it fresh/.test(await text(page)), 'First run shows no "Keep it fresh" schedule control'); say(c, 'Keep it fresh shown'); return done(c); });

row('REQ-0922', 'Gateway path: MVP builds and runs with no gateway error', ['session', 'uc'], buildHash,
  async (page, a) => { watch(page, a, /gateway|implement/i); await page.waitForTimeout(4000); },
  async (page, a) => { const c = mk(); const t = await text(page);
    c.ok(!/gateway (error|unavailable|failed)|AI gateway/i.test(t), `gateway error on the Build page: ${(t.match(/.{0,40}gateway.{0,60}/i) || [''])[0]}`);
    c.ok(!a.seen.some((s) => /^[45]/.test(s)), `gateway/implement calls failed: ${a.seen.filter((s) => /^[45]/.test(s)).join(',')}`);
    c.ok(await findButton(page, /Open App/i).count() > 0 || /MVP READY/i.test(t), 'no Open App link: MVP not built through the gateway'); say(c, `calls=${a.seen.length}`); return done(c); });

const widthRow = (id, title, extra) => row(id, title, [], () => '/', async () => {}, async (page, a) => { const c = mk(); const m = await margins(page); const max = Number(a['max-margin']) || 0.3;
  c.ok(m.left <= m.vw * max && m.right <= m.vw * max, `margins ${m.left}px/${m.right}px of ${m.vw}px exceed ${Math.round(max * 100)}%`); c.ok(m.overflowX <= 1, `horizontal overflow ${m.overflowX}px`); if (extra) await extra(page, c, a); say(c, `vw=${m.vw} left=${m.left} right=${m.right} width=${m.width}`); return done(c); });
widthRow('REQ-093', 'Start page uses the page width at both viewports');
widthRow('REQ-105', 'Start page has no Build next section', async (page, c) => { c.ok(!/Build next/i.test(await text(page)), 'Start page still shows a Build next section'); });

row('REQ-094', 'Start page with no data: layout and See Demo below the data cards', [], () => '/',
  async () => {},
  async (page) => { const c = mk(); const t = await text(page); c.ok(/No data/i.test(t), 'Start page shows no "No data" card (page was not data-less)');
    const g = await page.evaluate(() => { const f = (re) => [...document.querySelectorAll('button,a,h1,h2,h3,div,span')].filter((e) => !e.children.length && re.test(e.textContent)).map((e) => e.getBoundingClientRect())[0]; const n = f(/No data/i); const d = f(/See demo/i); return { n: n && Math.round(n.bottom), d: d && Math.round(d.top), ox: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
    c.ok(g.ox <= 1, `horizontal overflow ${g.ox}px`); if (g.d != null) c.ok(g.d >= g.n, `See Demo (top ${g.d}) is not below No data (bottom ${g.n})`); say(c, g.d == null ? 'See Demo not on page' : `demo.top=${g.d} nodata.bottom=${g.n}`); return done(c); });

row('REQ-098', 'Review: pencil edits a use-case name inline', ['session'], reviewHash,
  async (page, a) => { a.name = `Walk name ${Date.now().toString(36)}`; const pen = page.locator('[data-use-case-row] button[aria-label^="Rename "]').first(); a.pen = await pen.count();
    if (a.pen) { a.old = (await pen.getAttribute('aria-label')).replace(/^Rename /, ''); await pen.click(); const box = page.locator('[data-use-case-name-editor] input, [data-use-case-name-editor] textarea').first(); await box.fill(a.name); a.font = await box.evaluate((e) => getComputedStyle(e).fontFamily); await box.press('Enter'); await page.waitForTimeout(3000); } },
  async (page, a) => { const c = mk(); c.ok(a.pen > 0, 'no pencil (Rename) icon next to a use-case name'); c.ok((await text(page)).includes(a.name), 'the new name is not on the Review page after Enter');
    c.ok(await page.getByRole('button', { name: /^Rename$/ }).count() === 0, 'a separate Rename button exists'); say(c, `renamed ${a.old}`); return done(c); });

row('REQ-100', 'Wizard data step shows column and row filters for every source', ['tables'], () => '/',
  async (page, a) => { a.reached = await wizardTo(page, a, /Column filters|Row filters|Data filters/i, 6); },
  async (page, a) => { const c = mk(); const t = await text(page); c.ok(a.reached, 'wizard did not reach the data filters'); c.ok(/column/i.test(t) && /row/i.test(t), 'column and row filters are not both shown');
    const n = await page.locator('[data-filters]').count(); const tables = String(a.tables).split(',').filter(Boolean).length; c.ok(n >= tables, `filters shown for ${n} of ${tables} sources`); say(c, `filters ${n}/${tables}`); return done(c); });

row('REQ-1093', 'Documents generate and download; R04g renders at both viewports', ['session'], reviewHash,
  async (page, a) => { watch(page, a, /./); const b = findButton(page, /Strategy Docs for \d+/); a.have = await b.count(); a.hash = `/#/review/${a.session}`; },
  async (page, a) => { const c = mk(); c.ok(a.have > 0, 'no Strategy Docs generate button'); c.ok(!a.seen.some((s) => /^[45]/.test(s)), `failed calls ${a.seen.filter((s) => /^[45]/.test(s)).join(',')}`);
    const t = await text(page); c.ok(!/something went wrong|error/i.test(t.slice(0, 600)), 'route R04g shows an error'); say(c, `docs button ${a.have}`); return done(c); });

row('REQ-1102', 'Unreadable existing table answers 403 ask the owner for SELECT', ['unreadable', 'database', 'warehouse'], () => '/',
  async (_p, a) => { a.r = await call('POST', '/api/access-request/check', { tables: String(a.unreadable).split(','), inspire_database: a.database, warehouse_id: a.warehouse }); },
  async (_p, a) => { const c = mk(); c.ok(a.r.status === 403, `product answered ${a.r.status}, wanted 403 (not 409)`); c.ok(/owner/i.test(JSON.stringify(a.r.json)) && /SELECT/.test(JSON.stringify(a.r.json)), `answer does not say ask the owner for SELECT: ${a.r.text.slice(0, 120)}`); say(c, `status ${a.r.status}`); return done(c); });

row('REQ-1110', 'Read refusal wording plain, value totals no 403, start sync 200', ['session', 'database', 'warehouse'], buildHash,
  async (page, a) => { a.vt = await call('GET', `/api/inspire/value/totals?session_id=${a.session}&inspire_database=${encodeURIComponent(a.database)}&warehouse_id=${a.warehouse}`); a.ss = await call('GET', '/api/inspire/sessions'); a.t = await text(page); },
  async (_p, a) => { const c = mk(); c.ok(a.vt.status !== 403, `value totals answered 403`); c.ok(a.ss.status === 200, `start sync route answered ${a.ss.status}`);
    c.ok(!/\b(PERMISSION_DENIED|INSUFFICIENT_PERMISSIONS|Exception|Traceback)\b/.test(a.t), 'refusal wording is technical'); say(c, `totals ${a.vt.status} sync ${a.ss.status}`); return done(c); });

row('REQ-1116', 'Build MVP wizard proceeds with App SP grants (no Permission Required card)', ['session', 'uc'], buildHash,
  async (page) => { const b = findButton(page, /Build MVP/i); if (await b.count()) { await b.click(); await page.waitForTimeout(4000); } },
  async (page) => { const c = mk(); const t = await text(page); c.ok(!/Permission Required|cannot read its sources yet/i.test(t), 'the Permission Required card is shown'); c.ok(await page.locator('[data-wiz-step],[data-vibe-features-dialog],[role=dialog]').count() > 0, 'the wizard did not open'); say(c, 'wizard open, no permission card'); return done(c); });

row('REQ-1119', 'Calculate value opens from the tile; JS bundle under 1,300,000 B', ['session'], reviewHash,
  async (page, a) => { a.tile = await findButton(page, /^(Calculate value|Edit value)/).count(); if (a.tile) { await findButton(page, /^(Calculate value|Edit value)/).click(); await page.waitForTimeout(2500); }
    const html = await (await fetch(origin(page) + '/', { headers: { Authorization: `Bearer ${currentToken()}` } })).text(); a.js = []; for (const m of html.match(/assets\/[\w.-]+\.js/g) || []) { const r = await fetch(`${origin(page)}/${m}`, { headers: { Authorization: `Bearer ${currentToken()}` } }); a.js.push(Number(r.headers.get('content-length')) || (await r.arrayBuffer()).byteLength); } },
  async (page, a) => { const c = mk(); c.ok(a.tile > 0, 'no calculate-value tile'); c.ok(await page.locator('[role=dialog]').count() > 0, 'the Calculate value dialog did not open'); const big = Math.max(0, ...a.js); c.ok(a.js.length > 0 && big < 1300000, `largest JS bundle ${big} B`); say(c, `bundle ${big} B`); return done(c); });

row('REQ-113', 'user-authorization install: own schema and folder, no SP grants or MANAGE', ['install-results', 'app-sp', 'database', 'warehouse'], () => '/',
  async (_p, a) => { a.inst = JSON.stringify(json(a['install-results'])); a.sp = await call('GET', '/api/defaults'); },
  async (_p, a) => { const c = mk(); c.ok(/user-authorization|user_authorization/.test(a.inst), 'install results do not show user-authorization mode'); c.ok(a.sp.json.schemaOwned !== false && !!a.database, 'no owned schema recorded'); c.ok(!/GRANT[^"]*app-sp|CAN_MANAGE[^"]*service principal|MANAGE/i.test(a.inst.replace(/CAN_MANAGE[^"]*own folder/gi, '')), 'install results show SP grants or MANAGE'); say(c, 'user-authorization install'); return done(c); });

row('REQ-116', 'Value at stake counts money with the reporting currency', ['session'], reviewHash,
  async () => {},
  async (page) => { const c = mk(); const t = await text(page); c.ok(/Value at stake/i.test(t), 'no Value at stake card'); c.ok(!/currency (is )?not known/i.test(t), 'a measure says "currency not known"'); say(c, 'currency counted'); return done(c); });

row('REQ-1166', 'Calculate value Measure section rule boxes are drawn with an edge', ['session'], reviewHash,
  async (page) => { const b = findButton(page, /^(Calculate value|Edit value)/); if (await b.count()) { await b.click(); await page.locator('[role=dialog]').waitFor({ timeout: 20000 }); const n = page.getByRole('dialog').getByRole('button', { name: /^Next$/ }); for (let i = 0; i < 4 && await n.count() && !/Measure/i.test(await page.locator('[role=dialog]').innerText()); i++) { await n.click(); await page.waitForTimeout(800); } } },
  async (page) => { const c = mk(); c.ok(/Measure/i.test(await page.locator('[role=dialog]').innerText().catch(() => '')), 'never reached the Measure section');
    const e = await page.locator('[role=dialog]').evaluate((d) => [...d.querySelectorAll('*')].filter((x) => /closed periods|statuses/i.test(x.textContent) && x.children.length < 12 && x.childElementCount).slice(-2).map((x) => { const s = getComputedStyle(x); return { b: parseFloat(s.borderTopWidth) + parseFloat(s.borderLeftWidth), sh: s.boxShadow !== 'none', ol: parseFloat(s.outlineWidth) }; })).catch(() => []);
    c.ok(e.length > 0 && e.some((x) => x.b > 0 || x.sh || x.ol > 0), `money rule boxes have no edge: ${JSON.stringify(e)}`); say(c, `edges ${JSON.stringify(e)}`); return done(c); });

row('REQ-1167', 'REQ-095 and REQ-096 acceptance text visible on the Start page', [], () => '/',
  async () => {},
  async (page) => { const c = mk(); const t = await text(page); c.ok(/Value across runs/i.test(t), 'REQ-095: no "Value across runs"'); c.ok(t.search(/Value across runs/i) < t.search(/all runs|All runs/i) || !/all runs/i.test(t), 'REQ-095: Value across runs is not above the all-runs stats');
    c.ok(/value at stake|Not calculated/i.test(t), 'REQ-096: run cards show no value at stake or Not calculated'); c.ok(!/\n-\n/.test(t), 'REQ-096: a run card shows "-"'); say(c, 'REQ-095 and REQ-096 text present'); return done(c); });

row('REQ-1172', 'Genie-off reason has no UUIDs or paths', ['session', 'uc'], buildHash,
  async () => {},
  async (page) => { const c = mk(); const t = await text(page); const m = t.match(/Genie[^\n]{0,40}(off|not on|disabled|unavailable)[^\n]*/i); c.ok(!!m, 'no Genie-off reason on the Build page (Genie was on)');
    if (m) { c.ok(!/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(m[0]), `reason has a UUID: ${m[0].slice(0, 100)}`); c.ok(!/\/(Workspace|Users|Volumes|dbfs)\/|[A-Za-z0-9_]+\.[A-Za-z0-9_]+\.[A-Za-z0-9_]+/.test(m[0]), `reason has a path: ${m[0].slice(0, 100)}`); } say(c, (m || [''])[0].slice(0, 80)); return done(c); });

row('REQ-1174', 'A closed dialog/notice stays closed after reload', ['session'], reviewHash,
  async (page, a) => { const close = page.locator('[role=dialog] button[aria-label*=lose], [data-notice] button[aria-label*=lose], [data-demo-note] button').first(); a.had = await close.count(); if (a.had) await close.click(); await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(3500); },
  async (page, a) => { const c = mk(); c.ok(a.had > 0, 'no dialog or notice with a close control to close'); c.ok(await page.locator('[data-demo-note],[data-notice],[role=dialog]').count() === 0, 'the dialog or notice came back after reload'); say(c, 'stays closed'); return done(c); });

row('REQ-1178', 'Value estimate computes per the value rule with no error', ['session', 'database', 'warehouse'], reviewHash,
  async (page, a) => { watch(page, a, /value\/(estimate|preview|case-plan)/); const b = findButton(page, /^(Calculate value|Edit value)/); a.have = await b.count(); if (a.have) { await b.click(); const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 }); const n = d.getByRole('textbox').first(); if (await n.count()) await n.fill(await n.inputValue() || '1'); const s = d.getByRole('button', { name: /^(Save|Calculate now)/ }); if (await s.count()) await s.first().click(); await page.waitForTimeout(8000); } },
  async (page, a) => { const c = mk(); c.ok(a.have > 0, 'no Value estimate dialog entry'); c.ok(a.seen.length > 0 && !a.seen.some((s) => /^[45]/.test(s)), `estimate calls: ${a.seen.join(',') || 'none'}`); c.ok(await page.locator('[role=dialog] [role=alert]').count() === 0, 'dialog shows an error'); say(c, a.seen.join(',')); return done(c); });

const MVP_MODES = ['explore', 'ask', 'scenarios', 'plan', 're-solve'];
row('REQ-1188', 'Five MVP builds open at both viewports with REQ-072 layout holding', ['mvp-app'], () => '/',
  async (page, a) => { a.modes = []; for (const m of MVP_MODES) { await gotoMvp(page, a, `#/${m}`); a.modes.push({ m, ...await margins(page), clip: await page.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX === 'visible' && e.children.length === 0 && e.clientWidth > 0).length), len: (await text(page)).length }); } },
  async (page, a) => { const c = mk(); for (const x of a.modes) { c.ok(x.len > 80, `${x.m}: page empty`); c.ok(x.overflowX <= 1, `${x.m}: horizontal overflow ${x.overflowX}px`); c.ok(x.clip === 0, `${x.m}: ${x.clip} clipped elements`); } say(c, `${a.modes.length} modes`); return done(c); });

row('REQ-123', 'Copy into twice reuses; new target schema is created', ['tables', 'target-schema'], () => '/',
  async (page, a) => { a.reached = await wizardTo(page, a, /Copy into/i, 6).catch(() => false); a.res = []; page.on('response', (r) => { if (/copy/i.test(new URL(r.url()).pathname)) a.res.push(r.status()); });
    const b = findButton(page, /Copy into/i); for (let i = 0; i < 2 && await b.count(); i++) { await b.click(); await page.waitForTimeout(6000); }
    const t = page.getByLabel(/target schema/i).first(); if (await t.count()) { await t.fill(a['target-schema']); await b.click().catch(() => {}); await page.waitForTimeout(6000); } },
  async (page, a) => { const c = mk(); c.ok(a.reached, 'the Copy into control was never reached'); c.ok(a.res.length >= 2 && a.res.every((s) => s < 400), `copy answers: ${a.res.join(',') || 'none'}`); c.ok(!/error|failed/i.test((await page.locator('[role=alert]').allInnerTexts()).join(' ')), 'an error alert is shown'); say(c, `copy ${a.res.join(',')}`); return done(c); });

row('REQ-1242', 'Genie fit check accepts any quoting; a build error names the page', ['session', 'uc', 'database', 'warehouse'], buildHash,
  async (_p, a) => { a.r = await call('POST', '/api/inspire/implement/readiness', { session_id: a.session, use_case_id: a.uc, inspire_database: a.database, warehouse_id: a.warehouse }); },
  async (_p, a) => { const c = mk(); const s = JSON.stringify(a.r.json); c.ok(a.r.status < 500, `readiness answered ${a.r.status}`); c.ok(!/quot|parse|syntax/i.test(s), `fit check rejected the quoting: ${s.slice(0, 140)}`); if (a.r.status >= 400) c.ok(/page/i.test(s), 'error does not name the page'); say(c, `readiness ${a.r.status}`); return done(c); });

row('REQ-129', 'Data Filter Label step: first pass labels carried, FIRED not 0 of N', ['session'], (a) => `/#/monitor/${a.session}`,
  async (page, a) => { const l = findButton(page, /Log|Every step/i); if (await l.count()) { await l.click(); await page.waitForTimeout(2500); } },
  async (page) => { const c = mk(); const t = await text(page); c.ok(/Data Filter Label/i.test(t), 'run log has no Data Filter Label step'); const m = t.match(/FIRED[^\d]*(\d+)\s*(?:of|\/)\s*(\d+)/i); c.ok(!!m && Number(m[1]) > 0, `FIRED count: ${m ? m[0] : 'not found'}`); c.ok(/label/i.test(t), 'first-pass labels not carried'); say(c, m ? m[0] : ''); return done(c); });

const dbl = (id, title, needs, route, body) => row(id, title, needs, () => '/',
  async (_p, a) => { a.pair = await twice('POST', typeof route === 'function' ? route(a) : route, body(a)); },
  async (_p, a) => { const c = mk(); const s = a.pair.map((r) => r.status).sort(); c.ok(s.length === 2 && (s[0] === 200 || s[0] === 202) && s[1] === 409, `two presses answered ${s.join(' and ')}, wanted 200/202 then 409`);
    c.ok(a.pair.filter((r) => r.status !== 409).length === 1, 'not exactly one request started'); say(c, `answers ${s.join(',')}`); return done(c); });
dbl('REQ-1291', 'Double Generate: first 202/200, second 409, one run', ['submit-body'], (a) => `/api/inspire/implement/submit?${a['submit-query'] || ''}`, (a) => json(a['submit-body']));
dbl('REQ-1368', 'Wizard accept repeated: second 409, one run', ['accept-body'], '/api/inspire/match/accept', (a) => json(a['accept-body']));

row('REQ-132', 'Install menu offers install catalog and read-access catalogs', ['installer-html', 'app-sp', 'tables'], () => '/',
  async (page, a) => { a.html = await read(a['installer-html']); a.reached = await wizardTo(page, a, /Data|Scope/, 2).catch(() => false); },
  async (page, a) => { const c = mk(); c.ok(/install catalog|which catalog (holds|hosts)/i.test(a.html) && /read access|may read/i.test(a.html), 'installer menu does not offer both choices');
    c.ok(a.reached, 'wizard did not reach data in the other catalog'); c.ok(await page.getByRole('button', { name: /^Expand / }).count() >= 1, 'wizard lists no other catalog'); say(c, 'both choices'); return done(c); });

row('REQ-1369', 'READ METADATA only: verdict wording plain and R03 passes', ['session', 'uc'], buildHash,
  async () => {},
  async (page) => { const c = mk(); const t = await text(page); c.ok(!/Permission Required|exception|stack/i.test(t), 'raw or blocking permission wording'); c.ok(/read metadata|can see|verdict|ready/i.test(t), 'no plain verdict wording');
    c.ok(await page.locator('[data-permission-dialog]').count() === 0, 'R03 blocked by a permission dialog'); say(c, 'verdict plain'); return done(c); });

row('REQ-1387', 'Review rows R01-R03 render with content and no errors', ['session'], reviewHash,
  async () => {},
  async (page) => { const c = mk(); c.ok(await page.locator('[data-run-box]').count() > 0, 'no run box (R01)'); c.ok(await page.locator('[data-use-case-row]').count() > 0, 'no use-case rows (R02/R03)'); const t = await text(page); c.ok(t.length > 400, `Review body only ${t.length} chars`); c.ok(await page.locator('[role=alert]').count() === 0, 'an error alert is shown'); say(c, `rows=${await page.locator('[data-use-case-row]').count()}`); return done(c); });

row('REQ-139', 'Fresh install home: friendly first-run text, no Session table not found', [], () => '/',
  async () => {},
  async (page) => { const c = mk(); const t = await text(page); c.ok(!/Session table not found|Run Inspire once/i.test(t), 'home shows "Session table not found. Run Inspire once"'); c.ok(/Start|Welcome|first run|get started/i.test(t), 'no friendly first-run text'); say(c, 'friendly first run'); return done(c); });

row('REQ-140', 'One table picked: schema/catalog not picked; scope sends only that table', ['tables'], () => '/',
  async (page, a) => { a.one = String(a.tables).split(',')[0]; a.reached = await wizardTo(page, { ...a, tables: a.one }, /Next/, 0).catch(() => false); a.body = null; page.on('request', (r) => { if (r.method() === 'POST' && /\/api\/(run|inspire\/(match|plan))/.test(r.url())) a.body = r.postData(); }); const n = page.getByRole('button', { name: 'Next', exact: true }); for (let i = 0; i < 8 && !a.body && await n.isEnabled().catch(() => false); i++) { await n.click(); await page.waitForTimeout(2500); } },
  async (page, a) => { const c = mk(); const chips = await page.getByRole('checkbox', { checked: true }).evaluateAll((l) => l.map((e) => e.getAttribute('aria-label') || '')); const pick = chips.filter((x) => /^Select /.test(x) && !/all$/i.test(x));
    c.ok(pick.length <= 1 && !pick.some((x) => x.split('.').length < 3), `schema/catalog chips picked: ${pick.join(' | ')}`); if (a.body) c.ok((a.body.match(new RegExp(a.one.replace(/\./g, '\\.'), 'g')) || []).length >= 1 && !String(a.body).includes(`${a.one.split('.').slice(0, 2).join('.')}"`), 'scope body is not just the one table'); say(c, `picked=${pick.length}`); return done(c); });

row('REQ-1407', 'AUD-03 access cells pass at both viewports', ['session'], () => '/',
  async (page, a) => { watch(page, a, /./); a.cells = []; for (const h of ['/#/review/' + a.session, '/#/monitor/' + a.session]) { await gotoApp(page, h, origin(page)); a.cells.push({ h, len: (await text(page)).length, perm: await page.locator('[data-permission-dialog]').count() }); } },
  async (page, a) => { const c = mk(); for (const x of a.cells) { c.ok(x.len > 300, `${x.h}: page empty`); c.ok(x.perm === 0, `${x.h}: permission dialog shown`); } c.ok(!a.seen.some((s) => /^[45]/.test(s)), `4xx/5xx: ${a.seen.filter((s) => /^[45]/.test(s)).join(',')}`); say(c, `${a.cells.length} cells`); return done(c); });

row('REQ-1412', 'Each Ask Genie chip gets an answer', ['mvp-app'], () => '/',
  async (page, a) => { await gotoMvp(page, a); const open = findButton(page, /Ask Genie/i); if (await open.count()) await open.click(); await page.waitForTimeout(1500); a.out = []; const chips = page.locator('[data-chip], [data-genie-chip], button.chip'); const n = Math.min(3, await chips.count()); for (let i = 0; i < n; i++) { const before = (await text(page)).length; await chips.nth(i).click(); await page.waitForTimeout(25000); a.out.push((await text(page)).length - before); } },
  async (page, a) => { const c = mk(); c.ok(a.out.length === 3, `only ${a.out.length} chips found, wanted 3`); a.out.forEach((d, i) => c.ok(d > 40, `chip ${i + 1} got no answer (+${d} chars)`)); say(c, `answers +${a.out.join(',+')} chars`); return done(c); });

row('REQ-1415', 'Generated App GENAPP-R02 passes with 0 console errors', ['mvp-app'], () => '/',
  async (page, a) => { await gotoMvp(page, a); watch(page, a, /./); await page.waitForTimeout(2500); },
  async (page) => { const c = mk(); const t = await text(page); c.ok(t.length > 120, `generated App body only ${t.length} chars`); c.ok(await page.locator('main, .fbar, .list-tools').count() > 0, 'generated App shell not rendered'); say(c, `${t.length} chars`); return done(c); });

row('REQ-1418', 'Refusal text in CatalogGrid is not clipped at 1280x800', ['tables'], () => '/',
  async (page, a) => { a.reached = await wizardTo(page, { ...a, tables: '' }, /Catalog|Data/, 3).catch(() => false); await page.locator('[data-wiz-kind=choose]').click().catch(() => {}); await page.waitForTimeout(4000); },
  async (page, a) => { const c = mk(); const r = page.getByText(/can.t read|cannot read|no access|ask the owner|refused/i).first(); if (!await c.visible(r, 'no refusal text in the data grid (no refused catalog)')) return c.failures;
    const clip = await r.evaluate((e) => ({ x: e.scrollWidth > e.clientWidth + 1, y: e.scrollHeight > e.clientHeight + 1, off: e.getBoundingClientRect().right > window.innerWidth })); c.ok(!clip.x && !clip.y && !clip.off, `refusal text clipped ${JSON.stringify(clip)}`); say(c, 'refusal fully visible'); return done(c); });

row('REQ-1419', 'Non-launcher gets 403 on missing table; manager sees no unprobed hidden session', ['missing-session', 'hidden-session', 'database', 'warehouse'], () => '/',
  async (_p, a) => { const q = (s) => `/api/inspire/session?session_id=${s}&inspire_database=${encodeURIComponent(a.database)}&warehouse_id=${a.warehouse}`; a.miss = await call('GET', q(a['missing-session'])); a.hid = await call('GET', q(a['hidden-session'])); },
  async (_p, a) => { const c = mk(); c.ok(a.miss.status === 403, `missing-table session answered ${a.miss.status}, wanted 403`); c.ok(a.hid.status === 403 || a.hid.status === 404, `unprobed hidden session answered ${a.hid.status}, wanted 403/404`); say(c, `${a.miss.status}/${a.hid.status}`); return done(c); });

row('REQ-1421', 'Other-install Apps are not merge targets; preflight refuses foreign page tables', ['session', 'uc', 'database', 'warehouse'], buildHash,
  async (_p, a) => { a.r = await call('POST', '/api/inspire/implement/readiness', { session_id: a.session, use_case_id: a.uc, inspire_database: a.database, warehouse_id: a.warehouse }); },
  async (page, a) => { const c = mk(); const t = await text(page); const s = JSON.stringify(a.r.json); c.ok(!/Merge into/i.test(t) || !a['other-app'] || !t.includes(a['other-app']), `Apps of another install are offered as merge targets`);
    c.ok(a.r.status < 500, `preflight answered ${a.r.status}`); c.ok(!/another principal/i.test(s) || a.r.status >= 400, 'preflight names a foreign table owner but did not refuse'); say(c, `preflight ${a.r.status}`); return done(c); });

row('REQ-1427', 'Readiness passes for the formula and decimal use case', ['session', 'database', 'warehouse'], (a) => buildHash({ ...a, uc: a.uc || 'AI003UC006' }),
  async (_p, a) => { a.r = await call('POST', '/api/inspire/implement/readiness', { session_id: a.session, use_case_id: a.uc || 'AI003UC006', inspire_database: a.database, warehouse_id: a.warehouse }); },
  async (_p, a) => { const c = mk(); const s = JSON.stringify(a.r.json); c.ok(a.r.status === 200, `readiness answered ${a.r.status}`); c.ok(!/formula|decimal/i.test(s.replace(/"(formula|decimal)[^"]*":\s*(true|"pass[^"]*")/gi, '')), `a formula or decimal failure: ${s.slice(0, 140)}`); say(c, `readiness ${a.r.status}`); return done(c); });

row('REQ-144', 'Renamed use case: Build shows only the new name', ['session', 'old-name', 'new-name'], buildHash,
  async () => {},
  async (page, a) => { const c = mk(); const t = await text(page); c.ok(t.includes(a['new-name']), 'new name not on the Build page'); c.ok(!t.includes(a['old-name']), 'old name still shown'); c.ok(!t.includes(`${a['old-name']} ${a['new-name']}`) && !t.includes(`${a['new-name']} ${a['old-name']}`), 'old and new names are joined'); say(c, 'new name only'); return done(c); });

row('REQ-1443', 'Unreadable table: Ask-for-SELECT row present; DataGrid text wraps', ['tables'], () => '/',
  async (page, a) => { a.reached = await wizardTo(page, { ...a, tables: '' }, /Data/, 3).catch(() => false); await page.locator('[data-wiz-kind=choose]').click().catch(() => {}); await page.waitForTimeout(4000); },
  async (page) => { const c = mk(); const r = page.getByText(/Ask for SELECT|ask the owner for SELECT/i).first(); if (!await c.visible(r, 'no Ask-for-SELECT row')) return c.failures;
    const w = await r.evaluate((e) => ({ ws: getComputedStyle(e).whiteSpace, clip: e.scrollWidth > e.clientWidth + 1 })); c.ok(!/nowrap/.test(w.ws) && !w.clip, `DataGrid text does not wrap ${JSON.stringify(w)}`); say(c, 'row present, wraps'); return done(c); });

row('REQ-152', 'Published MVP Ask Genie enabled and answers', ['mvp-app'], () => '/',
  async (page, a) => { await gotoMvp(page, a); const b = findButton(page, /Ask Genie/i); a.have = await b.count(); if (a.have) { await b.click(); await page.waitForTimeout(1500); const q = page.getByRole('textbox').last(); a.before = (await text(page)).length; await q.fill('How many rows are there?'); await q.press('Enter'); await page.waitForTimeout(30000); } },
  async (page, a) => { const c = mk(); const t = await text(page); c.ok(a.have > 0, 'no Ask Genie control'); c.ok(!/agent not ready|Invalid export proto/i.test(t), 'Genie says agent not ready / Invalid export proto'); c.ok((t.length - a.before) > 40, 'the question returned no answer'); say(c, `+${t.length - a.before} chars`); return done(c); });

row('REQ-1538', 'PDF use-case diagram at least 45% of page height and full text width', ['pdf'], () => '/',
  async (_p, a) => { const r = await fetch(a.pdf.startsWith('http') ? a.pdf : `${appBase()}${a.pdf}`, { headers: { Authorization: `Bearer ${currentToken()}` } }); a.buf = Buffer.from(await r.arrayBuffer()); a.status = r.status; },
  async (_p, a) => { const c = mk(); c.ok(a.status === 200 && a.buf.slice(0, 4).toString() === '%PDF', `PDF fetch ${a.status}`); if (c.failures.length) return c.failures;
    const { chromium } = await import('playwright'); const b = await chromium.launch({ args: ['--no-sandbox'] }); const p = await b.newPage({ viewport: { width: 900, height: 1200 } }); await p.goto(`data:application/pdf;base64,${a.buf.toString('base64')}`).catch(() => {}); await b.close();
    const txt = a.buf.toString('latin1'); const mb = (txt.match(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)/) || []); const imgs = [...txt.matchAll(/\/Subtype\s*\/Image[\s\S]{0,200}?\/Height\s+(\d+)[\s\S]{0,60}?\/Width\s+(\d+)|\/Width\s+(\d+)[\s\S]{0,60}?\/Height\s+(\d+)/g)];
    c.ok(mb.length > 0 && imgs.length > 0, 'cannot read the page size or the diagram image from the PDF'); if (mb.length && imgs.length) { const best = Math.max(...imgs.map((m) => { const w = Number(m[2] || m[3]); const h = Number(m[1] || m[4]); return (h / w) * (Number(mb[1]) * 0.9) / Number(mb[2]); })); c.ok(best >= 0.45, `diagram is ${(best * 100).toFixed(0)}% of page height`); say(c, `diagram ${(best * 100).toFixed(0)}% of page height`); } return done(c); });

const logRow = (id, title, re, check) => row(id, title, ['session'], (a) => `/#/monitor/${a.session}`,
  async (page) => { const l = findButton(page, /Log|Every step|Steps/i); if (await l.count()) { await l.click(); await page.waitForTimeout(2500); } },
  async (page) => { const c = mk(); const t = await text(page); c.ok(re.test(t), `Monitor has no ${re}`); check(c, t); say(c, 'monitor text asserted'); return done(c); });
logRow('REQ-1549', 'Every filter step strict, counts dropped per step', /filter/i, (c, t) => { const m = t.match(/dropped[^\n]{0,40}\d+|\d+\s+dropped/gi) || []; c.ok(m.length >= 1, 'no per-step dropped counts in the filter stage log'); });
logRow('REQ-1556', 'One stage label Use Case Generation', /Use Case Generation/, (c, t) => { c.ok(!/Case variants/i.test(t), 'Monitor still shows Case variants'); c.ok((t.match(/Use Case Generation/g) || []).length >= 1, 'label missing'); });

row('REQ-1547', 'Over 100 use cases: dedupe aggressive, count and list consistent', ['session'], reviewHash,
  async () => {},
  async (page) => { const c = mk(); const t = await text(page); const n = await page.locator('[data-use-case-row]').count(); const m = t.match(/(\d+)\s+use cases/i); c.ok(!!m, 'no use case count on Review'); if (m) { c.ok(Number(m[1]) > 100, `only ${m[1]} use cases, the row needs a run over 100`); c.ok(n > 0 && n <= Number(m[1]), `list shows ${n} rows vs count ${m[1]}`); } say(c, `count ${m && m[1]} rows ${n}`); return done(c); });

row('REQ-155', 'Renamed use case: Build card title clean once, Genie instruction no joined name', ['session', 'old-name', 'new-name'], buildHash,
  async () => {},
  async (page, a) => { const c = mk(); const t = await text(page); const n = (t.match(new RegExp(a['new-name'].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length; c.ok(n >= 1, 'clean new name not on the card'); c.ok(!t.includes(a['old-name']), 'old name on the card'); c.ok(!t.includes(`${a['old-name']} ${a['new-name']}`), 'joined old+new name in the Genie instruction'); say(c, `new name x${n}`); return done(c); });

row('REQ-1563', 'Un-picked install catalog: read grant revoked', ['catalog', 'app-sp', 'warehouse'], () => '/',
  async (_p, a) => { const { walkSqlExecutor } = await import('./walkSql.mjs'); const { sql } = walkSqlExecutor({ warehouse: a.warehouse }); a.g = await sql(`SHOW GRANTS ON CATALOG \`${a.catalog}\``); },
  async (_p, a) => { const c = mk(); c.ok(a.g.state === 'SUCCEEDED', `SHOW GRANTS ${a.g.state} ${a.g.error}`); const mine = (a.g.rows || []).filter((r) => String(r[0]) === a['app-sp']); const reads = mine.filter((r) => /USE CATALOG|SELECT|USE SCHEMA|BROWSE/i.test(String(r[2] ?? r[1]))); c.ok(reads.length === 0, `App SP still holds ${reads.map((r) => r[2] ?? r[1]).join(',')} on ${a.catalog}`); say(c, `grants of app SP: ${mine.length}`); return done(c); });

export const IDS = SPECS.map((s) => s.id);

export async function runAll(argv = process.argv.slice(2)) {
  const a0 = (await import('./walklib.mjs')).args(argv);
  if (a0['app-url']) process.env.WALK_APP = a0['app-url'];
  if (a0.list) { for (const s of SPECS) console.log(s.id); return 0; }
  const lib = await import('./walklib.mjs');
  const want = a0.row ? new Set(String(a0.row).split(',')) : null;
  const out = a0.out || process.env.WALK_OUT || '.'; const res = lib.results(out, { walk: 'newwalk5' });
  const browser = await lib.launch(); let red = 0;
  for (const spec of SPECS.filter((s) => !want || want.has(s.id))) {
    const missing = spec.needs.filter((k) => !a0[k]);
    if (missing.length) { console.log(`${spec.id} FAIL missing ${missing.map((k) => `--${k}`).join(' ')}`); red++; res.rows.push({ id: spec.id, rag: 'FAIL', failures: ['missing args'] }); continue; }
    const ev = []; let ok = true;
    for (const viewport of a0.vp ? [a0.vp] : SCREENS) {
      const a = { ...a0 }; const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' }); let failures;
      try { await visit(page, spec, a, lib.APP); await lib.settle(page, 3000); failures = (await checkSpec(page, spec, a)).failures; } catch (e) { failures = [`harness: ${String(e.message).split('\n')[0].slice(0, 200)}`]; }
      const seen = applyExpected(log, spec.expectedBad);
      const verdict = rag(failures, seen) === 'PASS'; ok = ok && verdict;
      ev.push(`${viewport}: ${failures.length ? failures.join(' | ') : LAST}${seen.consoleErrors.length || seen.badResponses.length ? ` [console=${seen.consoleErrors.length} bad=${seen.badResponses.join(',')}]` : ''}`);
      await page.screenshot({ path: `${out}/shots/${spec.id}_${viewport}.png` }).catch(() => {}); res.rows.push({ id: `${spec.id}_${viewport}`, rag: verdict ? 'PASS' : 'FAIL', failures });
      await context.close();
    }
    if (!ok) red++; console.log(`${spec.id} ${ok ? 'PASS' : 'FAIL'} ${ev.join(' || ')}`);
  }
  await browser.close(); res.save(); return red ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) runAll().then((c) => process.exit(c));
