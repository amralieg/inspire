// REQ-616 R03: per-click outcome for each control the generic walk rated NO-EFFECT. Each control is clicked on a fresh page; the row
// records what changed (hash, scroll, theme, dialogs, headings, page text, the control's own text/aria state, API requests), and whether it is a
// current-page marker (aria-current) or a real no-op. A no-op control that is not a current-page marker is a defect.
import { dismissBlockers, servedAssets, labelMatches, isCurrentMarker, freshPage, reachableX } from './walk616_lib.mjs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const VP = a.viewport || 'desktop';
const res = results(out, { walk: 'walk616_noeffect', viewport: VP });
const browser = await launch(); const { page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
// --empty-runs: a fresh state with no runs. The walk SP shares one database, so the walk answers GET /api/inspire/sessions with an empty list instead of deleting runs; the page then renders its own empty state (ResultsPage.jsx, RunsPage.jsx RunsEmpty).
if (a['empty-runs']) await page.route((u) => u.pathname === '/api/inspire/sessions', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ sessions: [] }) }));
const reqs = []; page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api')) reqs.push(`${r.method()} ${u.pathname}`); });
const THEME = /^Switch to (light|dark) mode$/i;
// [id, route, path of labels clicked first, control label (string or regexp)]
const T = [
  ['HOME-Agent', '#/home', [], 'Agent'], ['HOME-WhatYouGet', '#/home', [], 'What you get'], ['HOME-HowItWorks', '#/home', [], 'How it works'],
  ['HOME-GetStarted-01Start', '#/home', ['Get Started'], '01 Start'], ['HOME-GetStarted-Theme', '#/home', ['Get Started'], THEME],
  ['START-01Start', '#/start', [], '01 Start'], ['START-Theme', '#/start', [], THEME], ['START-Change', '#/start', [], 'Change'], ['START-Recent', '#/start', [], 'Recent'],
  ['REVIEW-03Review', '#/start', ['03 Review'], '03 Review'], ['REVIEW-Theme', '#/start', ['03 Review'], THEME],
  ['RUN-05Run', '#/start', ['05 Run'], '05 Run'], ['RUN-Theme', '#/start', ['05 Run'], THEME], ['RUN-ReadAgain', '#/start', ['05 Run'], 'Read the deployed use cases again'],
  ['VIEWALL-03Review', '#/start', ['View all runs'], '03 Review'], ['VIEWALL-Theme', '#/start', ['View all runs'], THEME],
  ['VALUE-01Start', '#/start', ['Value across all runs'], '01 Start'], ['VALUE-Theme', '#/start', ['Value across all runs'], THEME],
  ['VALUE-Heading', '#/start', ['Value across all runs'], 'Value across all runs'], ['VALUE-Change', '#/start', ['Value across all runs'], 'Change'],
  ['WIZ-NoProfile', '#/start', ['Start New Discovery'], 'No profile'],
  ['ABOUT-01Start', '#/start', ['About this value'], '01 Start'], ['ABOUT-Theme', '#/start', ['About this value'], THEME],
  ['ABOUT-Heading', '#/start', ['About this value'], 'About this value'], ['ABOUT-Change', '#/start', ['About this value'], 'Change'],
  ['CHANGE-01Start', '#/start', ['Change'], '01 Start'], ['CHANGE-Theme', '#/start', ['Change'], THEME], ['CHANGE-Change', '#/start', ['Change'], 'Change'],
];
const only = a.only ? String(a.only).split(',') : null;
const SEL = 'button, a[href], [role=tab], [role=button], summary';
const visibleControls = () => page.evaluate((S) => [...document.querySelectorAll(S)].filter((e) => e.getBoundingClientRect().width > 2).map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30)).filter(Boolean).slice(0, 40), SEL).catch(() => []);
const pick = async (label) => {
  const all = page.locator(SEL); const n = await all.count(); const hits = [];
  for (let i = 0; i < n; i++) {
    const el = all.nth(i);
    const [txt, vis] = await el.evaluate((e) => { const r = e.getBoundingClientRect(); return [(e.getAttribute('aria-label') || e.innerText || e.title || '').trim().replace(/\s+/g, ' '), r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden']; }).catch(() => ['', false]);
    if (!vis) continue;
    if (labelMatches(txt, label) && reachableX(await el.boundingBox().catch(() => null), page.viewportSize().width)) hits.push(el);
  }
  return hits.length ? hits[0] : null;
};
const snap = (el) => el.evaluate((e) => {
  const d = document; const own = e.closest('button,a,[role=button],[role=tab],summary') || e;
  let h = 0; const t = d.body.innerText; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
  return {
    hash: location.hash, scroll: Math.round(window.scrollY) + Math.round((d.querySelector('[data-landing-slides]') || {}).scrollTop || 0), main: Math.round((d.querySelector('main') || d.body).scrollTop || 0),
    theme: [d.documentElement.className, d.documentElement.getAttribute('data-theme'), (localStorage.getItem('inspire_theme') || '')].join('|'),
    dialogs: d.querySelectorAll('[role=dialog],[aria-modal=true],dialog[open]').length, textHash: h, textLen: t.length,
    heads: [...d.querySelectorAll('h1,h2,h3')].map((x) => x.innerText.trim().slice(0, 30)).join('|'),
    ownText: (own.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 50), ownLabel: own.getAttribute('aria-label') || '',
    ownAria: ['aria-expanded', 'aria-pressed', 'aria-checked', 'aria-selected', 'aria-current'].map((k) => own.getAttribute(k) && `${k}=${own.getAttribute(k)}`).filter(Boolean).join(','),
    tag: own.tagName.toLowerCase(), href: own.getAttribute('href') || '', cursor: getComputedStyle(own).cursor,
    focused: d.activeElement === own,
  };
});
await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
res.rows.push({ id: `${VP}_served_assets`, verdict: 'INFO', assets: await servedAssets(page) }); res.save();
for (const [id, route, path, label] of T) {
  if (only && !only.includes(id)) continue;
  const m = mark(log); reqs.length = 0;
  await freshPage(page, `${APP}/${route}`); await settle(page, 5000);
  let ok = true;
  let failedAt = ''; const dismissed = [];
  const clear = async () => { const t = await dismissBlockers(page); if (t) dismissed.push(t); };
  for (const p of path) { const el = await pick(p); if (!el) { ok = false; failedAt = `path control not found: ${p}`; break; } await clear(); await el.click({ timeout: 8000 }).catch((e) => { ok = false; failedAt = `path click failed: ${p}: ${String(e.message).split('\n').filter((l) => /intercepts|not visible|outside|detached|not stable|disabled/.test(l)).join(' ').slice(0, 160) || String(e.message).split('\n')[0].slice(0, 80)}`; }); if (!ok) break; await settle(page, 1200); }
  await clear(); const el = ok ? await pick(label) : null;
  if (!el) {
    const seen = await visibleControls(); await page.screenshot({ path: `${out}/shots/${VP}_${id}.png` }).catch(() => {});
    res.rows.push({ id: `${VP}_${id}`, verdict: 'NOT-FOUND', route, path, label: String(label), dismissedPermissionModal: dismissed, failedAt: failedAt || 'target control not found after the path', hash: await page.evaluate(() => location.hash), visibleControls: seen }); res.save(); console.log(id, 'NOT-FOUND', failedAt); continue;
  }
  const s0 = await snap(el); reqs.length = 0; await clear();
  await el.click({ timeout: 8000 }).catch(() => {}); await settle(page, 1200);
  const el2 = (await pick(label)) || (typeof label === 'string' ? null : await pick(THEME)) || (await pick(THEME));
  const s1 = el2 ? await snap(el2) : { ...s0, gone: true };
  await page.screenshot({ path: `${out}/shots/${VP}_${id}.png` }).catch(() => {});
  const kinds = [];
  if (s0.hash !== s1.hash) kinds.push('navigated'); if (s0.scroll !== s1.scroll || s0.main !== s1.main) kinds.push('scrolled');
  if (s0.theme !== s1.theme) kinds.push('theme-changed'); if (s0.dialogs !== s1.dialogs) kinds.push('dialog');
  if (s0.heads !== s1.heads) kinds.push('headings'); if (s0.textHash !== s1.textHash) kinds.push('page-text');
  if (s0.ownText !== s1.ownText || s0.ownLabel !== s1.ownLabel) kinds.push('control-label-flipped'); if (s0.ownAria !== s1.ownAria) kinds.push('aria-state');
  if (s1.gone) kinds.push('control-gone');
  if (reqs.length) kinds.push(`requests:${[...new Set(reqs)].join(';').slice(0, 120)}`);
  const current = isCurrentMarker(s0.ownAria); const d = since(log, m);
  const bad = d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length;
  const verdict = bad ? 'FAIL' : kinds.length ? 'EFFECT' : current ? 'NOOP-CURRENT-PAGE' : 'NOOP-DEFECT';
  res.rows.push({ id: `${VP}_${id}`, verdict, route, path, label: String(label), kinds, dismissedPermissionModal: dismissed, before: s0, after: s1, ...d }); res.save();
  console.log(id, verdict, kinds.join(',') || '-', s0.ownAria, s0.tag);
}
res.save(); await browser.close();
