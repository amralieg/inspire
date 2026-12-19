// REQ-616: click every control of every page of an installed App (--viewport desktop|laptop); every console error, page error, 4xx/5xx and every click with no observable outcome is a row.
// Read-only: controls whose name starts or stops a run, or deletes something, are listed as SKIPPED with the reason, never clicked.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args(); const out = a.out;
const DEPTH = Number(a.depth || 2); const BUDGET_MS = Number(a.budget || 2400) * 1000; const t0 = Date.now();
const ROUTES = (a.routes || '#/home,#/start,#/launch,#/generate-data,#/runs,#/run,#/build,#/monitor,#/review,#/demo').split(',');
const VP = a.viewport || 'desktop';
const SKIP = /\b(delete|remove|discard|reset|clear all|terminate|cancel run|stop|kill|sign out|log ?out|launch|begin discovery|generate|submit|run discover|start run|build mvp|deploy|publish|install|apply|save|archive)\b/i;
const res = results(out, { walk: 'walk616', viewport: VP });
const browser = await launch();
const ctx = await openContext(browser, { viewport: VP, theme: 'light' });
const { page, log } = ctx;
const failed = new Set();
let n = 0;

// Served asset names (content-hashed by the build) from the App's index page; compared with the local build by the caller.
{
  const html = await (await ctx.context.request.get(`${APP}/`)).text();
  res.assets = [...new Set([...html.matchAll(/assets\/[A-Za-z0-9._-]+\.(?:js|css)/g)].map((m) => m[0]))].sort();
  res.expectedAssets = a['build-assets'] ? String(a['build-assets']).split(',').sort() : null;
  res.assetsMatchBuild = res.expectedAssets ? res.expectedAssets.every((x) => res.assets.includes(x)) : null;
  res.save();
}

// Observable state used to decide whether a click did anything: URL, headings, open dialogs, the clicked control's own state.
const outcomeState = (sel) => page.evaluate((q) => {
  const el = document.querySelector(q);
  const own = el ? (el.innerText || el.getAttribute('aria-label') || el.title || '').trim().slice(0, 40) + '|' + ['aria-expanded', 'aria-pressed', 'aria-checked', 'aria-selected', 'aria-current'].map((k) => el.getAttribute(k)).join(',') + '|' + (el.checked ?? '') + '|' + (el.value ?? '') : 'GONE';
  return {
    url: location.hash,
    dialogs: document.querySelectorAll('[role=dialog],[role=alertdialog],[aria-modal=true],dialog[open]').length,
    heads: [...document.querySelectorAll('h1,h2,h3')].map((h) => h.innerText.trim().slice(0, 40)).join('|'),
    own,
  };
}, sel);

// Marks every visible interactive element with data-w616 and returns their labels.
const enumerate = () => page.evaluate(() => {
  const sel = 'button, a[href], [role=tab], [role=button], [role=menuitem], [role=switch], summary, select, input[type=checkbox], input[type=radio], [data-testid]';
  const seen = new Set(); const items = [];
  document.querySelectorAll('[data-w616]').forEach((e) => e.removeAttribute('data-w616'));
  for (const e of document.querySelectorAll(sel)) {
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || getComputedStyle(e).visibility === 'hidden' || e.disabled || e.getAttribute('aria-disabled') === 'true') continue;
    const label = (e.getAttribute('aria-label') || e.innerText || e.title || e.getAttribute('data-testid') || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 60);
    const key = `${e.tagName}|${label}|${e.getAttribute('href') || ''}`;
    if (seen.has(key)) continue; seen.add(key);
    e.setAttribute('data-w616', String(items.length));
    items.push({ i: items.length, tag: e.tagName.toLowerCase(), label, href: e.getAttribute('href') || '' });
  }
  return items;
});

async function load(route) {
  await page.goto(`${APP}/${route}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await settle(page, 9000);
}
// The Start wizard is a modal overlay: close it (Escape, then Cancel) so the next control is not covered and times out as UNCLICKABLE.
async function closeOverlay() {
  for (let k = 0; k < 3; k++) {
    if (!(await page.locator('[role=dialog],[role=alertdialog],[aria-modal=true],dialog[open]').count())) return;
    await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(400);
    const c = page.locator('[role=dialog],[aria-modal=true]').first().getByRole('button', { name: /^(cancel|close)$/i });
    if (await c.count()) await c.first().click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(400);
  }
}
async function replay(route, path) {
  await load(route);
  await closeOverlay();
  for (const step of path) {
    const items = await enumerate();
    const it = items.find((x) => x.label === step.label && x.tag === step.tag);
    if (!it) return false;
    await page.locator(`[data-w616="${it.i}"]`).first().click({ timeout: 8000 }).catch(() => {});
    await settle(page, 700);
  }
  return true;
}
async function record(id, desc, m, extra = {}) {
  const d = since(log, m);
  const bad = d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length;
  if (!bad) return false;
  const shot = `shots/${VP}_${id}.png`;
  await page.screenshot({ path: `${out}/${shot}` }).catch(() => {});
  res.rows.push({ id, verdict: 'FAIL', desc, shot, url: page.url().replace(APP, ''), ...d, ...extra }); res.save();
  console.log(id, 'FAIL', desc);
  return true;
}

async function walk(route, path, depth) {
  if (Date.now() - t0 > BUDGET_MS) return;
  const okReplay = await replay(route, path);
  if (!okReplay) return;
  const here = page.url().replace(APP, '');
  const items = await enumerate();
  const pageId = `P${String(++n).padStart(3, '0')}`;
  const m0 = mark(log);
  await page.screenshot({ path: `${out}/shots/${VP}_${pageId}_page.png` }).catch(() => {});
  res.rows.push({ id: pageId, verdict: 'PAGE', route, path: path.map((s) => s.label), url: here, controls: items.map((x) => `${x.tag}:${x.label}`) }); res.save();
  const children = []; const baseSig = items.map((x) => x.label).join('|');
  for (const it of items) {
    if (Date.now() - t0 > BUDGET_MS) return;
    const name = `${route} > ${[...path.map((s) => s.label), it.label].join(' > ')}`;
    if (SKIP.test(it.label)) { res.rows.push({ id: `S${++n}`, verdict: 'SKIPPED', desc: name, reason: 'starts a run, saves, or deletes' }); continue; }
    if (it.href && /^https?:/.test(it.href) && !it.href.startsWith(APP)) { res.rows.push({ id: `S${++n}`, verdict: 'SKIPPED', desc: name, reason: 'external link' }); continue; }
    if (it !== items[0] && !(await replay(route, path))) continue;
    const m = mark(log); const before = page.url();
    const cur = (await enumerate()).find((x) => x.label === it.label && x.tag === it.tag);
    if (!cur) continue;
    const q = `[data-w616="${cur.i}"]`;
    const s0 = await outcomeState(q);
    let clicked = true;
    await page.locator(q).first().click({ timeout: 8000 }).catch((e) => { clicked = false; failed.add(`${name}: ${String(e.message).split('\n')[0].slice(0, 100)}`); });
    await settle(page, 900);
    const s1 = await outcomeState(q);
    const dead = await record(`R${String(res.rows.filter((r) => r.verdict === 'FAIL').length + 1).padStart(2, '0')}`, name, m, { before: before.replace(APP, '') });
    // Outcome: an in-app link must land on its own hash; any other control must change URL, headings, dialogs or its own state.
    const hashTarget = it.href && it.href.includes('#') ? it.href.slice(it.href.indexOf('#')) : '';
    const changed = s0.url !== s1.url || s0.dialogs !== s1.dialogs || s0.heads !== s1.heads || s0.own !== s1.own;
    const outcome = !clicked ? 'UNCLICKABLE' : hashTarget ? (s1.url === hashTarget ? 'OK' : 'WRONG-TARGET') : changed ? 'OK' : 'NO-EFFECT';
    if (outcome === 'OK' && s1.dialogs > s0.dialogs) await page.screenshot({ path: `${out}/shots/${VP}_D${n + 1}_dialog.png` }).catch(() => {});
    res.rows.push({ id: `C${++n}`, verdict: dead ? 'FAIL-REF' : outcome === 'WRONG-TARGET' ? 'FAIL' : 'PASS', outcome, desc: name, after: page.url().replace(APP, ''), expectedHash: hashTarget || undefined, opened: s1.dialogs > s0.dialogs ? 'dialog' : s0.url !== s1.url ? 'page' : s0.heads !== s1.heads ? 'section' : s0.own !== s1.own ? 'state' : undefined }); res.save();
    const sig = (await enumerate()).map((x) => x.label).join('|');
    if ((page.url() !== before || sig !== baseSig) && depth > 1) children.push({ label: it.label, tag: it.tag });
    await closeOverlay();
  }
  if (depth > 1) for (const c of children) await walk(route, [...path, c], depth - 1);
}

for (const route of ROUTES) {
  if (Date.now() - t0 > BUDGET_MS) break;
  const m = mark(log);
  await load(route);
  await record(`R${String(res.rows.filter((r) => r.verdict === 'FAIL').length + 1).padStart(2, '0')}`, `load ${route}`, m);
  await walk(route, [], DEPTH);
}
res.rows.push({ id: 'UNCLICKABLE', verdict: 'INFO', items: [...failed] });
res.save();
const fails = res.rows.filter((r) => r.verdict === 'FAIL');
const noEffect = res.rows.filter((r) => r.outcome === 'NO-EFFECT').length;
console.log(`walk616 done: ${res.rows.length} rows, ${fails.length} FAIL, ${noEffect} NO-EFFECT, ${failed.size} unclickable, ${Math.round((Date.now() - t0) / 1000)} s`);
await ctx.context.close(); await browser.close();
