import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { checks, visit, checkSpec, applyExpected, rag, SCREENS } from './rowwalk.mjs';
import { tickTables, waitNextEnabled } from './walkpick.mjs';
import { currentToken } from './walkToken.mjs';
import { DOCS_BUTTON, DOCS_WAIT_MS } from './fixture.mjs';
import { spec as aud03 } from './walkaud03.mjs';
import { spec as genappR02 } from './walkgenapp_r02.mjs';

const wsGet = async (path) => { const r = await fetch(String(process.env.WALK_HOST || '').replace(/\/$/, '') + path, { headers: { Authorization: `Bearer ${currentToken()}` } }).catch(() => null); if (!r) return { status: 0, json: {} }; return { status: r.status, json: await r.json().catch(() => ({})) }; };
const fontOf = (e) => { const s = getComputedStyle(e); return `${s.fontFamily}|${s.fontSize}`; };
const cleanText = (page) => page.evaluate(() => { const b = document.body.cloneNode(true); b.querySelectorAll('button,a,nav,header').forEach((e) => e.remove()); return b.innerText.replace(/\s+/g, ' '); });
const MAGIC = { pdf: '%PDF', xlsx: 'PK\u0003\u0004', pptx: 'PK\u0003\u0004', docx: 'PK\u0003\u0004' };
const stepCounts = (t) => [...t.matchAll(/^.*\bfilter(?:\s+step)?\s*\d*\s*:.*$/gim)].map((m) => m[0]).filter((l) => /\d/.test(l));
const pathBoxes = (page) => page.split('\n').filter((l) => /^q .* (?:f|S|B) Q$/.test(l)).map((l) => { const xs = []; const ys = []; let n = []; for (const t of l.split(' ')) { if (/^-?[\d.]+$/.test(t)) n.push(Number(t)); else { if (t === 'm' || t === 'l') n.slice(-2).forEach((v, i) => (i ? ys : xs).push(v)); else if (t === 'c') n.slice(-6).forEach((v, i) => (i % 2 ? ys : xs).push(v)); n = []; } } return xs.length ? { x0: Math.min(...xs), x1: Math.max(...xs), h: Math.max(...ys) - Math.min(...ys) } : null; }).filter(Boolean);
function vectorDiagram(streams, W) {
  let best = null;
  for (const st of streams.filter((x) => x.includes('(Use case priority) Tj'))) {
    const k = st.match(/^([\d.]+) 0 0 -\1 0 [\d.]+ cm/m); const sc = k ? Number(k[1]) : 1; const pw = W / sc;
    const bs = pathBoxes(st).filter((b) => b.x1 - b.x0 < pw * 0.99); if (!bs.length) continue;
    const d = bs.reduce((a, b) => (b.h > a.h ? b : a)); const left = Math.min(...bs.map((b) => b.x0)) * sc;
    if (!best || d.h * sc > best.box.h) best = { box: { w: (d.x1 - d.x0) * sc, h: d.h * sc }, textW: W - 2 * left };
  }
  return best;
}
export function pdfBoxes(buf) {
  const raw = buf.toString('latin1'); const mb = raw.match(/\/MediaBox\s*\[\s*([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s*\]/);
  const W = mb ? Number(mb[3]) - Number(mb[1]) : 0; const H = mb ? Number(mb[4]) - Number(mb[2]) : 0; const ops = [];
  for (const m of raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) { const b = Buffer.from(m[1], 'latin1'); try { ops.push(inflateSync(b).toString('latin1')); } catch { ops.push(m[1]); } }
  const all = ops.join('\n'); const num = '(-?[\\d.]+)';
  const vec = vectorDiagram(ops, W);
  if (vec) return { W, H, ...vec };
  const imgs = [...all.matchAll(new RegExp(`${num} 0 0 ${num} ${num} ${num} cm\\s*/\\w+ Do`, 'g'))].map((m) => ({ w: Math.abs(Number(m[1])), h: Math.abs(Number(m[2])) }));
  const tx = [...all.matchAll(new RegExp(`${num} ${num} (?:Td|Tm)`, 'g'))].map((m) => Number(m[1]));
  const pts = [...all.matchAll(new RegExp(`${num} ${num} (?:m|l)\\b`, 'g'))].map((m) => [Number(m[1]), Number(m[2])]);
  const box = imgs.length ? { w: Math.max(...imgs.map((i) => i.w)), h: Math.max(...imgs.map((i) => i.h)) } : pts.length > 1 ? { w: Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0])), h: Math.max(...pts.map((p) => p[1])) - Math.min(...pts.map((p) => p[1])) } : null;
  const left = tx.length ? Math.min(...tx.filter((x) => x >= 0)) : 0;
  return { W, H, box, textW: tx.length ? W - 2 * left : 0 };
}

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

row('REQ-0861', 'Launch answer carries the real session_id; installer made <App folder>/mvp with CAN_MANAGE', ['launch-body', 'app-folder', 'app-sp'], () => '/',
  async (_p, a) => { a.l = await call('POST', '/api/run', launchBody(a, 3)); a.list = await call('GET', '/api/inspire/sessions'); a.ws = await call('GET', `/api/workspace/status?path=${encodeURIComponent(`${a['app-folder']}/mvp`)}`);
    a.acl = a.ws.json.object_id ? await wsGet(`/api/2.0/permissions/directories/${a.ws.json.object_id}`) : { status: 0, json: {} }; },
  async (_p, a) => { const c = mk(); const sid = String(a.l.json.session_id || ''); c.ok(/^\d+$/.test(sid), `launch answer session_id=${JSON.stringify(a.l.json.session_id)} (${a.l.status})`);
    c.ok(sid && JSON.stringify(a.list.json).includes(sid), `session_id ${sid} is not a real session in /api/inspire/sessions`); c.ok(a.ws.status === 200, `<App folder>/mvp status ${a.ws.status}`);
    c.ok(a.acl.status === 200, `mvp folder ACL read from the workspace answered ${a.acl.status}`);
    const mine = (a.acl.json.access_control_list || []).filter((e) => [e.service_principal_name, e.user_name, e.group_name].includes(a['app-sp']) && (e.all_permissions || []).some((p) => p.permission_level === 'CAN_MANAGE'));
    c.ok(mine.length > 0, `${a['app-sp']} has no CAN_MANAGE on the mvp folder`); say(c, `session_id=${sid} mvp folder CAN_MANAGE for ${a['app-sp']}`); return done(c); });

row('REQ-0872', 'Install of current dev is green; installer widgets match dev', ['install-results', 'installer-path'], () => '/',
  async (_p, a) => { a.inst = readFileSync(a['install-results'], 'utf8'); a.nb = await call('GET', `/api/workspace/export?path=${encodeURIComponent(a['installer-path'])}`); },
  async (_p, a) => { const c = mk(); const rags = [...String(a.inst).matchAll(/"rag"\s*:\s*"(\w+)"/g)].map((m) => m[1]); c.ok(rags.length > 0 && rags.every((r) => r === 'PASS'), `install results are not all PASS: ${rags.join(',') || 'no rag rows'}`);
    const nb = fileText(a.nb); c.ok(a.nb.status === 200 && nb.length > 0, `installed installer notebook export answered ${a.nb.status}`);
    c.ok(/99_advanced_/.test(nb), 'the installed installer has no 99_advanced_ widget'); c.ok(!/02_data_catalogs_inspire_may_read/.test(nb), 'the installed installer still names 02_data_catalogs_inspire_may_read'); say(c, `installed installer widgets match dev; ${rags.length} install rows PASS`); return done(c); });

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

row('REQ-094', 'Start page with no data: See Demo on its own row below the data cards (REQ-304), content narrow (REQ-303)', [], () => '/',
  async () => {},
  async (page) => { const c = mk(); const t = await text(page); c.ok(/No data/i.test(t), 'Start page shows no "No data" card (page was not data-less)'); c.ok(/See demo/i.test(t), 'Start page shows no See Demo');
    const g = await page.evaluate(() => { const f = (re) => [...document.querySelectorAll('button,a,h1,h2,h3,div,span,p')].filter((e) => !e.children.length && re.test(e.textContent)).map((e) => e.getBoundingClientRect())[0]; const n = f(/No data/i); const gd = f(/Generated data/i); const d = f(/See demo/i); const k = (document.querySelector('main') || document.body).firstElementChild;
      return { n: n && Math.round(n.bottom), g: gd && Math.round(gd.bottom), d: d && Math.round(d.top), w: k ? Math.round(k.getBoundingClientRect().width) : 0, ox: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
    c.ok(g.ox <= 1, `horizontal overflow ${g.ox}px`); c.ok(g.d != null && g.n != null && g.d >= Math.max(g.n, g.g ?? 0), `See Demo (top ${g.d}) is not on its own row below No data (bottom ${g.n}) and Generated data (bottom ${g.g})`);
    c.ok(g.w > 0 && g.w <= 800, `Start content is ${g.w}px wide, REQ-303 wants the narrower layout (max-w-3xl 768px)`); say(c, `demo.top=${g.d} nodata.bottom=${g.n} width=${g.w}`); return done(c); });

row('REQ-098', 'Review: pencil edits a use-case name inline in the same font', ['session'], reviewHash,
  async (page, a) => { a.name = `Walk name ${Date.now().toString(36)}`; const pen = page.locator('[data-use-case-row] button[aria-label^="Rename "]').first(); a.pen = await pen.count();
    if (a.pen) { a.old = (await pen.getAttribute('aria-label')).replace(/^Rename /, ''); a.font0 = await page.locator('[data-use-case-row]').first().getByText(a.old, { exact: true }).first().evaluate(fontOf).catch(() => ''); await pen.click();
      const box = page.locator('[data-use-case-name-editor] input, [data-use-case-name-editor] textarea').first(); await box.fill(a.name); a.font = await box.evaluate(fontOf); await box.press('Enter'); await page.waitForTimeout(3000); } },
  async (page, a) => { const c = mk(); c.ok(a.pen > 0, 'no pencil (Rename) icon next to a use-case name'); c.ok((await text(page)).includes(a.name), 'the new name is not on the Review page after Enter');
    c.ok(await page.getByRole('button', { name: /^Rename$/ }).count() === 0, 'a separate Rename button exists'); c.ok(!!a.font0 && a.font0 === a.font, `inline editor font ${a.font} differs from the name's font ${a.font0}`); say(c, `renamed ${a.old}; font ${a.font}`); return done(c); });

row('REQ-100', 'Wizard data step shows column and row filters for every source', ['tables'], () => '/',
  async (page, a) => { a.reached = await wizardTo(page, a, /Column filters|Row filters|Data filters/i, 6); },
  async (page, a) => { const c = mk(); const t = await text(page); c.ok(a.reached, 'wizard did not reach the data filters'); c.ok(/column/i.test(t) && /row/i.test(t), 'column and row filters are not both shown');
    const n = await page.locator('[data-filters]').count(); const tables = String(a.tables).split(',').filter(Boolean).length; c.ok(n >= tables, `filters shown for ${n} of ${tables} sources`); say(c, `filters ${n}/${tables}`); return done(c); });

row('REQ-1093', 'Documents generate and download as real files; R04g needs its route walk', ['session'], reviewHash,
  async (page, a) => { watch(page, a, /./); a.dl = []; const b = findButton(page, DOCS_BUTTON); a.have = await b.count();
    if (a.have) { await b.click(); await page.locator('[data-doc-file]').first().waitFor({ timeout: DOCS_WAIT_MS }).catch(() => {}); }
    a.names = await page.locator('[data-doc-file]').evaluateAll((l) => l.map((x) => x.dataset.docFile));
    for (const n of a.names.slice(0, 12)) { const loc = page.getByRole('button', { name: `Download ${n}`, exact: true }).first(); if (!await loc.count()) { a.dl.push({ n, size: 0, head: '' }); continue; }
      const [d] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }).catch(() => null), loc.click()]); const p = d && await d.path().catch(() => null); const buf = p ? readFileSync(p) : Buffer.alloc(0); a.dl.push({ n, size: buf.length, head: buf.subarray(0, 4).toString('latin1') }); } },
  async (page, a) => { const c = mk(); c.ok(a.have > 0, 'no Strategy Docs generate button'); c.ok(a.names.length > 0, 'no document file listed after generating'); c.ok(!a.seen.some((s) => /^[45]/.test(s)), `failed calls ${a.seen.filter((s) => /^[45]/.test(s)).join(',')}`);
    for (const x of a.dl) { const ext = (x.n.match(/\.(\w+)$/) || [])[1]; c.ok(x.size > 0 && (!MAGIC[ext] || x.head === MAGIC[ext]), `download ${x.n}: ${x.size} B, starts ${JSON.stringify(x.head)}`); }
    c.ok(false, 'BLOCKED: route R04g has no route definition or route_walk.mjs in this repo, so its render at both viewports is not walked here'); say(c, `${a.dl.length} files downloaded`); return done(c); });

row('REQ-1102', 'Unreadable existing table answers 403 ask the owner for SELECT', ['unreadable', 'database', 'warehouse'], () => '/',
  async (_p, a) => { a.r = await call('POST', '/api/access-request/check', { tables: String(a.unreadable).split(','), inspire_database: a.database, warehouse_id: a.warehouse }); },
  async (_p, a) => { const c = mk(); c.ok(a.r.status === 403, `product answered ${a.r.status}, wanted 403 (not 409)`); c.ok(/owner/i.test(JSON.stringify(a.r.json)) && /SELECT/.test(JSON.stringify(a.r.json)), `answer does not say ask the owner for SELECT: ${a.r.text.slice(0, 120)}`); say(c, `status ${a.r.status}`); return done(c); });

row('REQ-1110', 'Read refusal wording plain, value totals no 403, start sync 200', ['session', 'database', 'warehouse'], buildHash,
  async (page, a) => { a.vt = await call('GET', `/api/inspire/value/totals?session_id=${a.session}&inspire_database=${encodeURIComponent(a.database)}&warehouse_id=${a.warehouse}`); a.ss = await call('GET', '/api/inspire/sessions'); a.t = await text(page); },
  async (_p, a) => { const c = mk(); c.ok(a.vt.status !== 403, 'value totals answered 403'); c.ok(a.ss.status === 200, `start sync route answered ${a.ss.status}`);
    const r = a.t.match(/[^\n]*(can.t read|cannot read|no access|ask the owner|refus)[^\n]*/i); c.ok(!!r, 'no read refusal shown on the Build wizard: the App was not refused a read, so the wording was not judged');
    if (r) c.ok(!/\b(PERMISSION_DENIED|INSUFFICIENT_PERMISSIONS|Exception|Traceback)\b/.test(r[0]), `refusal wording is technical: ${r[0].slice(0, 100)}`); say(c, `totals ${a.vt.status} sync ${a.ss.status} refusal "${r ? r[0].slice(0, 60) : ''}"`); return done(c); });

row('REQ-1116', 'Build MVP wizard proceeds with App SP grants (no Permission Required card)', ['session', 'uc'], buildHash,
  async (page) => { const b = findButton(page, /Build MVP/i); if (await b.count()) { await b.click(); await page.waitForTimeout(4000); } },
  async (page) => { const c = mk(); const t = await text(page); c.ok(!/Permission Required|cannot read its sources yet/i.test(t), 'the Permission Required card is shown'); c.ok(await page.locator('[data-wiz-step],[data-vibe-features-dialog],[role=dialog]').count() > 0, 'the wizard did not open'); say(c, 'wizard open, no permission card'); return done(c); });

row('REQ-1119', 'Calculate value opens from the tile; JS bundle under 1,300,000 B', ['session'], reviewHash,
  async (page, a) => { a.tile = await findButton(page, /^(Calculate value|Edit value)/).count(); if (a.tile) { await findButton(page, /^(Calculate value|Edit value)/).click(); await page.waitForTimeout(2500); }
    const html = await (await fetch(origin(page) + '/', { headers: { Authorization: `Bearer ${currentToken()}` } })).text(); a.js = []; for (const m of html.match(/assets\/[\w.-]+\.js/g) || []) { const r = await fetch(`${origin(page)}/${m}`, { headers: { Authorization: `Bearer ${currentToken()}` } }); a.js.push(Number(r.headers.get('content-length')) || (await r.arrayBuffer()).byteLength); } },
  async (page, a) => { const c = mk(); c.ok(a.tile > 0, 'no calculate-value tile'); c.ok(await page.locator('[role=dialog]').count() > 0, 'the Calculate value dialog did not open'); const big = Math.max(0, ...a.js); c.ok(a.js.length > 0 && big < 1300000, `largest JS bundle ${big} B`); say(c, `bundle ${big} B`); return done(c); });

row('REQ-113', 'user-authorization install: own schema and folder, acts as the signed-in person, no SP grants or MANAGE', ['app-sp', 'database', 'app-folder', 'app-name'], () => '/',
  async (_p, a) => { a.me = (await wsGet('/api/2.0/preview/scim/v2/Me')).json.userName; a.schema = await wsGet(`/api/2.1/unity-catalog/schemas/${a.database}`); a.grants = await wsGet(`/api/2.1/unity-catalog/effective-permissions/schema/${a.database}?principal=${encodeURIComponent(a['app-sp'])}`);
    a.fo = await call('GET', `/api/workspace/status?path=${encodeURIComponent(a['app-folder'])}`); a.facl = a.fo.json.object_id ? await wsGet(`/api/2.0/permissions/directories/${a.fo.json.object_id}`) : { status: 0, json: {} }; a.app = await wsGet(`/api/2.0/apps/${encodeURIComponent(a['app-name'])}`); },
  async (_p, a) => { const c = mk(); c.ok(!!a.me && a.schema.status === 200 && a.schema.json.owner === a.me, `schema ${a.database} owner ${a.schema.json.owner} is not the signed-in person ${a.me}`);
    const sg = (a.grants.json.privilege_assignments || []).filter((g) => g.principal === a['app-sp']); c.ok(a.grants.status === 200 && sg.length === 0, `App SP holds grants on the schema: ${JSON.stringify(sg).slice(0, 100)} (status ${a.grants.status})`);
    c.ok(a.fo.status === 200, `own folder ${a['app-folder']} status ${a.fo.status}`); const mg = (a.facl.json.access_control_list || []).filter((e) => e.service_principal_name === a['app-sp'] && (e.all_permissions || []).some((p) => p.permission_level === 'CAN_MANAGE'));
    c.ok(a.facl.status === 200 && mg.length === 0, `App SP has CAN_MANAGE on the folder or the ACL was unreadable (${a.facl.status})`); c.ok((a.app.json.user_api_scopes || []).length > 0, 'the App has no user authorization scopes: it does not act as the signed-in person'); say(c, `owner ${a.me}`); return done(c); });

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
row('REQ-1188', 'Five MVP builds open at both viewports with the REQ-072 layout holding', ['mvp-apps'], () => '/',
  async (page, a) => { a.modes = []; const given = Object.fromEntries(String(a['mvp-apps']).split(',').map((x) => x.split('=')).filter((x) => x.length === 2));
    for (const m of MVP_MODES) { if (!given[m]) { a.modes.push({ m, missing: true }); continue; } await gotoApp(page, '', given[m].replace(/#.*$/, '').replace(/\/$/, '')); a.modes.push({ m, ...await margins(page), nav: await page.locator('nav, [role=navigation]').count(), h: await page.locator('h1, h2').count(),
      clip: await page.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX === 'visible' && e.children.length === 0 && e.clientWidth > 0).length), len: (await text(page)).length }); } },
  async (page, a) => { const c = mk(); for (const x of a.modes) { if (x.missing) { c.ok(false, `${x.m}: no App given in --mvp-apps (wanted ${MVP_MODES.join('=URL,')}=URL)`); continue; }
      c.ok(x.len > 80, `${x.m}: page empty`); c.ok(x.overflowX <= 1, `${x.m}: horizontal overflow ${x.overflowX}px`); c.ok(x.clip === 0, `${x.m}: ${x.clip} clipped elements`); c.ok(x.nav > 0 && x.h > 0, `${x.m}: no navigation or heading`); }
    c.ok(a.modes.length === MVP_MODES.length, `${a.modes.length} builds walked, wanted ${MVP_MODES.length}`); say(c, `${a.modes.length} builds`); return done(c); });

row('REQ-123', 'Copy into twice reuses; new target schema is created', ['tables', 'target-schema'], () => '/',
  async (page, a) => { a.pre = await wsGet(`/api/2.1/unity-catalog/schemas/${a['target-schema']}`); a.reached = await wizardTo(page, a, /Copy into/i, 6).catch(() => false); a.res = [];
    page.on('response', async (r) => { if (/copy/i.test(new URL(r.url()).pathname)) a.res.push({ status: r.status(), body: await r.text().catch(() => '') }); });
    const b = findButton(page, /Copy into/i); for (let i = 0; i < 2 && await b.count(); i++) { await b.click(); await page.waitForTimeout(6000); }
    const t = page.getByLabel(/target schema/i).first(); if (await t.count()) { await t.fill(a['target-schema']); await b.click().catch(() => {}); await page.waitForTimeout(6000); } a.post = await wsGet(`/api/2.1/unity-catalog/schemas/${a['target-schema']}`); },
  async (page, a) => { const c = mk(); c.ok(a.reached, 'the Copy into control was never reached'); c.ok(a.res.length >= 3 && a.res.every((r) => r.status < 400), `copy answers: ${a.res.map((r) => r.status).join(',') || 'none'}, wanted 3 successful`);
    const second = (a.res[1] || {}).body || ''; c.ok(/reus|refresh|identical|unchanged/i.test(second) && !/could not copy|already exists/i.test(second), `second copy was not reused or refreshed: ${second.slice(0, 100)}`);
    c.ok(a.pre.status === 404, `target schema ${a['target-schema']} existed before the walk (${a.pre.status}), so creation is not proven`); c.ok(a.post.status === 200, `target schema ${a['target-schema']} was not created (${a.post.status})`);
    c.ok(!/error|failed/i.test((await page.locator('[role=alert]').allInnerTexts()).join(' ')), 'an error alert is shown'); say(c, `copy ${a.res.map((r) => r.status).join(',')}, schema created`); return done(c); });

row('REQ-1242', 'Genie fit check accepts any quoting; a build error names the page', ['session', 'uc', 'database', 'warehouse'], buildHash,
  async (_p, a) => { a.r = await call('POST', '/api/inspire/implement/readiness', { session_id: a.session, use_case_id: a.uc, inspire_database: a.database, warehouse_id: a.warehouse }); },
  async (_p, a) => { const c = mk(); const s = JSON.stringify(a.r.json); c.ok(a.r.status < 500, `readiness answered ${a.r.status}`); c.ok(!/quot|parse|syntax/i.test(s), `fit check rejected the quoting: ${s.slice(0, 140)}`); if (a.r.status >= 400) c.ok(/page/i.test(s), 'error does not name the page'); say(c, `readiness ${a.r.status}`); return done(c); });

row('REQ-129', 'Data Filter Label step: first pass labels carried, FIRED not 0 of N', ['session'], (a) => `/#/monitor/${a.session}`,
  async (page, a) => { const l = findButton(page, /Log|Every step/i); if (await l.count()) { await l.click(); await page.waitForTimeout(2500); } },
  async (page) => { const c = mk(); const t = await text(page); const i = t.search(/Data Filter Label/i); c.ok(i >= 0, 'run log has no Data Filter Label step');
    const seg = i >= 0 ? t.slice(i, i + 600) : ''; const m = seg.match(/FIRED[^\d]*(\d+)\s*(?:of|\/)\s*(\d+)/i); c.ok(!!m && Number(m[1]) > 0, `FIRED count: ${m ? m[0] : 'not found in the Data Filter Label step'}`);
    const k = seg.match(/carried[^\d]*(\d+)\s*(?:of|\/)\s*(\d+)/i); c.ok(!!k && Number(k[1]) > 0, `first-pass labels carried: ${k ? k[0] : 'not found in the Data Filter Label step'}`); say(c, `${m ? m[0] : ''} ${k ? k[0] : ''}`); return done(c); });

const dbl = (id, title, needs, route, body) => row(id, title, needs, () => '/',
  async (_p, a) => { a.pair = await twice('POST', typeof route === 'function' ? route(a) : route, body(a)); },
  async (_p, a) => { const c = mk(); const s = a.pair.map((r) => r.status).sort(); c.ok(s.length === 2 && (s[0] === 200 || s[0] === 202) && s[1] === 409, `two presses answered ${s.join(' and ')}, wanted 200/202 then 409`);
    c.ok(a.pair.filter((r) => r.status !== 409).length === 1, 'not exactly one request started'); say(c, `answers ${s.join(',')}`); return done(c); });
dbl('REQ-1291', 'Double Generate: first 202/200, second 409, one run', ['submit-body'], (a) => `/api/inspire/implement/submit?${a['submit-query'] || ''}`, (a) => json(a['submit-body']));
dbl('REQ-1368', 'Wizard accept repeated: second 409, one run', ['accept-body'], '/api/inspire/match/accept', (a) => json(a['accept-body']));

row('REQ-132', 'Install menu offers install catalog and read-access catalogs; wizard reaches data in another catalog', ['installer-html', 'app-sp', 'tables'], () => '/',
  async (page, a) => { a.html = await read(a['installer-html']); a.reached = await wizardTo(page, a, /Column filters|Row filters|Data filters/i, 6).catch(() => false); },
  async (page, a) => { const c = mk(); c.ok(/install catalog|which catalog (holds|hosts)/i.test(a.html), 'installer menu does not let the person choose which catalog holds Inspire'); c.ok(/read access|may read/i.test(a.html), 'installer menu does not let the person choose which catalogs get read access');
    const tbl = String(a.tables).split(',')[0].split('.').pop(); c.ok(a.reached, 'wizard did not get past table election with the table of the other catalog'); c.ok((await text(page)).includes(tbl), `the table ${tbl} from the other catalog is not shown after election`); say(c, `both choices; ${tbl} reached`); return done(c); });

row('REQ-1369', 'READ METADATA only: verdict wording plain and R03 passes', ['session', 'uc'], buildHash,
  async (page, a) => { a.t = await text(page); await page.goto(`${origin(page)}${reviewHash(a)}`, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(3000); const b = findButton(page, /^(Calculate value|Edit value)/); a.r03 = await b.count(); if (a.r03) { await b.click(); a.dlg = await page.locator('[role=dialog]').first().waitFor({ timeout: 20000 }).then(() => true).catch(() => false); } },
  async (page, a) => { const c = mk(); const t = a.t; c.ok(!/Permission Required|exception|stack|PERMISSION_DENIED/i.test(t), 'raw or blocking permission wording');
    const v = t.match(/[^\n]*(can see|only see|metadata only|read metadata|cannot read the data)[^\n]*/i); c.ok(!!v, 'no plain verdict about metadata-only access on the Build page'); c.ok(await page.locator('[data-permission-dialog]').count() === 0, 'R03 blocked by a permission dialog');
    c.ok(a.r03 > 0 && a.dlg === true, `R03 (Review value dialog) did not open (tile ${a.r03}, dialog ${a.dlg})`); say(c, `verdict "${v ? v[0].slice(0, 60) : ''}", R03 dialog open`); return done(c); });

row('REQ-1387', 'Review rows R01-R03 render with content and no errors', ['session'], reviewHash,
  async () => {},
  async (page) => { const c = mk(); c.ok(await page.locator('[data-run-box]').count() > 0, 'no run box (R01)'); c.ok(await page.locator('[data-use-case-row]').count() > 0, 'no use-case rows (R02/R03)'); const t = await text(page); c.ok(t.length > 400, `Review body only ${t.length} chars`); c.ok(await page.locator('[role=alert]').count() === 0, 'an error alert is shown'); say(c, `rows=${await page.locator('[data-use-case-row]').count()}`); return done(c); });

row('REQ-139', 'Fresh install home: friendly first-run text, no Session table not found', [], () => '/',
  async () => {},
  async (page) => { const c = mk(); const t = await text(page); c.ok(!/Session table not found|Run Inspire once/i.test(t), 'home shows "Session table not found. Run Inspire once"'); const body = await cleanText(page); c.ok(/first run|get started|welcome|no runs yet|nothing here yet|no discoveries yet/i.test(body), `no friendly first-run text outside buttons and nav: ${body.slice(0, 80)}`); say(c, 'friendly first run'); return done(c); });

row('REQ-140', 'One table picked: schema/catalog not picked; scope sends only that table', ['tables'], () => '/',
  async (page, a) => { a.one = String(a.tables).split(',')[0]; a.reached = await wizardTo(page, { ...a, tables: a.one }, /Next/, 0).catch(() => false); a.body = null; page.on('request', (r) => { if (r.method() === 'POST' && /\/api\/(run|inspire\/(match|plan))/.test(r.url())) a.body = r.postData(); }); const n = page.getByRole('button', { name: 'Next', exact: true }); for (let i = 0; i < 8 && !a.body && await n.isEnabled().catch(() => false); i++) { await n.click(); await page.waitForTimeout(2500); } },
  async (page, a) => { const c = mk(); const chips = await page.getByRole('checkbox', { checked: true }).evaluateAll((l) => l.map((e) => e.getAttribute('aria-label') || '')); const pick = chips.filter((x) => /^Select /.test(x) && !/all$/i.test(x));
    c.ok(pick.length <= 1 && !pick.some((x) => x.split('.').length < 3), `schema/catalog chips picked: ${pick.join(' | ')}`); if (a.body) c.ok((a.body.match(new RegExp(a.one.replace(/\./g, '\\.'), 'g')) || []).length >= 1 && !String(a.body).includes(`${a.one.split('.').slice(0, 2).join('.')}"`), 'scope body is not just the one table'); say(c, `picked=${pick.length}`); return done(c); });

row('REQ-1407', 'AUD-03 four access cells pass at both viewports', ['access-cells'], () => '/',
  async (page, a) => { watch(page, a, /./); a.cells = json(a['access-cells']); a.out = []; for (const x of a.cells) { await gotoApp(page, `/#/monitor/${x.session}`, origin(page)); a.out.push({ ...x, fails: await aud03.expect(page, x) }); } },
  async (page, a) => { const c = mk(); c.ok(a.cells.length === 4, `${a.cells.length} access cells given, wanted 4 (catalog only the deployer reads, RLS/CLS table, inaccessible table, BROWSE grant)`);
    for (const x of a.out) c.ok(x.fails.length === 0, `cell ${x.unreadable}: ${x.fails.join('; ')}`); c.ok(!a.seen.some((s) => /^[45]/.test(s) && !s.startsWith('403')), `4xx/5xx: ${a.seen.filter((s) => /^[45]/.test(s)).join(',')}`); say(c, `${a.out.length} cells AUD-03`); return done(c); });

row('REQ-1412', 'Each Ask Genie chip gets an answer', ['mvp-app'], () => '/',
  async (page, a) => { await gotoMvp(page, a); const open = findButton(page, /Ask Genie/i); if (await open.count()) await open.click(); await page.waitForTimeout(1500); a.out = []; const chips = page.locator('[data-chip], [data-genie-chip], button.chip'); const n = Math.min(3, await chips.count()); for (let i = 0; i < n; i++) { const before = (await text(page)).length; await chips.nth(i).click(); await page.waitForTimeout(25000); a.out.push((await text(page)).length - before); } },
  async (page, a) => { const c = mk(); c.ok(a.out.length === 3, `only ${a.out.length} chips found, wanted 3`); a.out.forEach((d, i) => c.ok(d > 40, `chip ${i + 1} got no answer (+${d} chars)`)); say(c, `answers +${a.out.join(',+')} chars`); return done(c); });

row('REQ-1415', 'Generated App GENAPP-R02 passes with 0 console errors', ['mvp-app'], () => '/',
  async (page, a) => { await gotoMvp(page, a); watch(page, a, /./); await genappR02.steps(page, a); },
  async (page, a) => { const c = mk(); c.failures.push(...await genappR02.expect(page, a)); say(c, 'GENAPP-R02 decisions on every card step'); return done(c); });

row('REQ-1418', 'Refusal text in CatalogGrid is not clipped at 1280x800', ['tables'], () => '/',
  async (page, a) => { a.reached = await wizardTo(page, { ...a, tables: '' }, /Catalog|Data/, 3).catch(() => false); await page.locator('[data-wiz-kind=choose]').click().catch(() => {}); await page.waitForTimeout(4000); },
  async (page, a) => { const c = mk(); const r = page.getByText(/can.t read|cannot read|no access|ask the owner|refused/i).first(); if (!await c.visible(r, 'no refusal text in the data grid (no refused catalog)')) return c.failures;
    const clip = await r.evaluate((e) => ({ x: e.scrollWidth > e.clientWidth + 1, y: e.scrollHeight > e.clientHeight + 1, off: e.getBoundingClientRect().right > window.innerWidth })); c.ok(!clip.x && !clip.y && !clip.off, `refusal text clipped ${JSON.stringify(clip)}`); say(c, 'refusal fully visible'); return done(c); });

row('REQ-1419', 'Non-launcher gets 403 on missing table; manager sees no unprobed hidden session', ['missing-session', 'hidden-session', 'database', 'warehouse'], () => '/',
  async (_p, a) => { const q = (s) => `/api/inspire/session?session_id=${s}&inspire_database=${encodeURIComponent(a.database)}&warehouse_id=${a.warehouse}`; a.miss = await call('GET', q(a['missing-session'])); a.hid = await call('GET', q(a['hidden-session'])); },
  async (_p, a) => { const c = mk(); c.ok(a.miss.status === 403, `missing-table session answered ${a.miss.status}, wanted 403`); c.ok(a.hid.status === 403 || a.hid.status === 404, `unprobed hidden session answered ${a.hid.status}, wanted 403/404`); say(c, `${a.miss.status}/${a.hid.status}`); return done(c); });

row('REQ-1421', 'Other-install Apps are not merge targets; preflight refuses foreign page tables', ['session', 'uc', 'database', 'warehouse', 'other-app', 'foreign-uc'], buildHash,
  async (_p, a) => { a.r = await call('POST', '/api/inspire/implement/readiness', { session_id: a.session, use_case_id: a['foreign-uc'], inspire_database: a.database, warehouse_id: a.warehouse }); },
  async (page, a) => { const c = mk(); const t = await text(page); const s = JSON.stringify(a.r.json); c.ok(!t.includes(a['other-app']), `App ${a['other-app']} of another install is offered on the Build page`);
    c.ok(a.r.status >= 400 && a.r.status < 500, `preflight for ${a['foreign-uc']} answered ${a.r.status}, wanted a 4xx refusal`); c.ok(/implement_foreign_page_tables|another principal/i.test(s), `preflight does not name the foreign page tables: ${s.slice(0, 120)}`); say(c, `preflight ${a.r.status}`); return done(c); });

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
  async (_p, a) => { const c = mk(); c.ok(a.status === 200 && a.buf.subarray(0, 4).toString() === '%PDF', `PDF fetch ${a.status}`); if (c.failures.length) return c.failures;
    const m = pdfBoxes(a.buf); c.ok(m.W > 0 && !!m.box && m.textW > 0, `cannot read the page size, text width or diagram from the PDF (${JSON.stringify(m).slice(0, 100)})`);
    if (m.box && m.textW > 0) { c.ok(m.box.h / m.H >= 0.45, `diagram is ${(100 * m.box.h / m.H).toFixed(0)}% of page height`); c.ok(m.box.w >= m.textW - 1, `diagram ${Math.round(m.box.w)} pt is narrower than the text width ${Math.round(m.textW)} pt`); say(c, `diagram ${(100 * m.box.h / m.H).toFixed(0)}% high, ${Math.round(m.box.w)} of ${Math.round(m.textW)} pt wide`); } return done(c); });

const logRow = (id, title, re, check) => row(id, title, ['session'], (a) => `/#/monitor/${a.session}`,
  async (page) => { const l = findButton(page, /Log|Every step|Steps/i); if (await l.count()) { await l.click(); await page.waitForTimeout(2500); } },
  async (page) => { const c = mk(); const t = await text(page); c.ok(re.test(t), `Monitor has no ${re}`); check(c, t); say(c, 'monitor text asserted'); return done(c); });
row('REQ-1549', 'Every filter step strict, counts dropped per step', ['session'], (a) => `/#/monitor/${a.session}`,
  async (page) => { const l = findButton(page, /^Every step/i); if (await l.count()) { await l.click(); await page.waitForTimeout(2500); const g = page.getByRole('button', { name: /Use Case Prioritization/ }); if (await g.count()) { await g.first().click(); await page.waitForTimeout(1500); await g.last().click(); await page.waitForTimeout(2500); } } },
  async (page) => { const c = mk(); const t = await text(page); const steps = stepCounts(await page.locator('body').innerText()); c.ok(steps.length >= 2, `Monitor shows ${steps.length} filter steps with counts, wanted every step`);
    for (const s of steps) c.ok(/dropped\D{0,12}\d+|\d+\s+dropped/i.test(s), `filter step shows no dropped count: ${s.trim().slice(0, 90)}`); c.ok(t.length > 0, 'empty Monitor'); say(c, `${steps.length} filter steps`); return done(c); });
logRow('REQ-1556', 'One stage label Use Case Generation', /Use Case Generation/, (c, t) => { c.ok(!/Case variants/i.test(t), 'Monitor still shows Case variants'); c.ok((t.match(/Use Case Generation/g) || []).length >= 1, 'label missing'); });

row('REQ-1547', 'Over 100 use cases: dedupe aggressive, count and list consistent', ['session'], (a) => `/#/monitor/${a.session}`,
  async (page, a) => { const l = findButton(page, /Log|Every step|Steps/i); if (await l.count()) { await l.click(); await page.waitForTimeout(2500); } a.mon = await text(page);
    await page.goto(`${origin(page)}${reviewHash(a)}`, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(3500); a.rows = await page.locator('[data-use-case-row]').count(); a.rev = await text(page);
    a.cand = await call('GET', `/api/inspire/candidates?session_id=${a.session}&inspire_database=${encodeURIComponent(a.database)}&warehouse_id=${a.warehouse}`); },
  async (_p, a) => { const c = mk(); const d = a.mon.match(/dedup\w*[^\n]*?(\d+)\s+(?:removed|dropped|duplicates?)/i); const g = a.mon.match(/(\d+)\s+use cases?\s+(?:generated|before)/i); const n = a.rev.match(/(\d+)\s+use cases/i);
    c.ok(!!g && Number(g[1]) > 100, `run generated ${g ? g[1] : 'unknown'} use cases, the row needs a run over 100`); c.ok(!!d, 'Monitor log has no dedupe line with a removed count'); c.ok(!!n, 'no use case count on Review');
    if (g && d && n) { c.ok(Number(g[1]) - Number(d[1]) === Number(n[1]), `generated ${g[1]} - removed ${d[1]} != Review count ${n[1]}`); c.ok(a.rows > 0 && a.rows <= Number(n[1]), `list shows ${a.rows} rows vs count ${n[1]}`); }
    const cands = (a.cand && a.cand.json && a.cand.json.candidates) || []; const byId = new Map(cands.map((x) => [String(x.candidate_id), x])); const merged = cands.filter((x) => x.merged_into);
    c.ok(a.cand && a.cand.status === 200 && cands.length > 0, `candidates list answered ${a.cand && a.cand.status} with ${cands.length} rows, wanted the session's merge record`);
    for (const m of merged) { const t = byId.get(String(m.merged_into)); c.ok(!!t && t !== m && !t.merged_into, `removed use case ${m.candidate_id} names ${m.merged_into} as its twin, which is not a kept use case: not a true duplicate`); }
    if (d) c.ok(merged.length >= Number(d[1]), `Monitor says ${d[1]} removed but only ${merged.length} removed use cases name the kept twin they duplicate`);
    say(c, `${g && g[1]} generated, ${d && d[1]} removed, ${n && n[1]} listed`); return done(c); });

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
    await (await import('./rowwalk.mjs')).resolveFromApp(a0, spec.needs);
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
